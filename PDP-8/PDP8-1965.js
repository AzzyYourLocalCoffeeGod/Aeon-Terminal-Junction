'use strict';

/**
 * PDP-8 core (DEC, 1965): 12-bit words, 4096 words of memory, 8 basic instructions.
 *
 * Registers: AC (12-bit accumulator), L (1-bit link), PC (12-bit), MQ, switch register.
 *
 * Instruction word (memory-reference, opcodes 0-5):
 *   bits 0-2   opcode  (0 AND, 1 TAD, 2 ISZ, 3 DCA, 4 JMS, 5 JMP)
 *   bit  3     indirect
 *   bit  4     page (0 = page zero, 1 = the page the instruction is on)
 *   bits 5-11  offset within the 128-word page
 * Opcode 6 = IOT (input/output), opcode 7 = OPR (operate, three groups).
 *
 * Not implemented yet: interrupts (ION/IOFF are no-ops), EAE multiply/divide,
 * extended memory (fields). EAE instructions halt the machine with a fault.
 */

const MASK = 0o7777;
const oct = (n, w = 4) => n.toString(8).padStart(w, '0');

class PDP8 {
    constructor(bus) {
        this.bus = bus;
        this.reset();
    }

    reset() {
        this.pc = 0o200; // convention; on real hardware you key in the start address
        this.ac = 0;
        this.l = 0;
        this.mq = 0;
        this.sr = 0; // front-panel switch register
        this.halted = false;
        this.fault = null;
        this.instructionCount = 0;
    }
    /** Skip the next instruction (used by skip instructions and devices). */
    skip() {
        this.pc = (this.pc + 1) & MASK;
    }
    /** Run one instruction. Returns true while the machine is still running. */
    step() {
        if (this.halted) return false;

        const instrAddr = this.pc;
        const instr = this.bus.read(instrAddr);
        this.pc = (instrAddr + 1) & MASK;

        const op = instr >> 9;
        if (op <= 5) this._memRef(op, instr, instrAddr);
        else if (op === 6) this._iot(instr);
        else this._operate(instr);

        this.instructionCount++;
        return !this.halted;
    }

    /** Run until halted or `maxSteps` instructions. Returns instructions executed. */
    run(maxSteps = 100000) {
        let n = 0;
        while (n < maxSteps && this.step()) n++;
        return n;
    }

    state() {
        return {
            pc: this.pc, ac: this.ac, l: this.l, mq: this.mq,
            halted: this.halted, fault: this.fault,
        };
    }

    toString() {
        return `PC=${oct(this.pc)} AC=${oct(this.ac)} L=${this.l}
        MQ=${oct(this.mq)}`;
    }

    // ---- memory-reference instructions ------------------------------------
    
    _effectiveAddress(instr, instrAddr) {
        let ea = instr & 0o177; //offset
        if (instr & 0o200) ea |= instrAddr & 0o7600; //current page (instr page)
        if (instr & 0o400) {           // indirect iirc
            if (ea >= 0o10 && ea <= 0o17) {//this auto-index register
                this.bus.write(ea, (this.bus.read(ea) + 1) & MASK);
            }
            ea = this.bus.read(ea); 
        }
        return ea;
    }

    _memRef(op, instr, instrAddr) {
        const ea = this._effectiveAddress(instr, instrAddr);
        const bus = this.bus;
        switch(op) {
            case 0: //AND 0 = AND its the first assigned bit
              this.ac &= bus.read(ea);
              break;
            
            case 1: { //TAD complementing add, carry out comps l
                const sum = this.ac + bus.read(ea);
                if (sum > MASK) this.l ^= 1;
                this.ac = sum & MASK;
                break;
            }
            case 2: { //ISZ I should have not lost the paper i wrote this down on
                const v = (bus.read(ea) + 1 & MASK);
                bus.write(ea, v);
                if (v === 0) this.skip();
                break;
            }
            case 3: // DCA
                bus.write(ea, this.ac);
                this.ac = 0;
                break;

            case 4: //JMS
                bus.write(ea, this.pc);
                this.pc = (ea + 1) & MASK;
                break;
            
            case 5: //JMP
                this.pc = ea;
                break;

        }
    }
    // IOT time; its cold outside and tea is great :)
    _iot(instr) {
        const code = (instr >> 3) & 0o77;
        const pulses = instr & 7;
        const device = this.bus.devices.get(code);
        if (device) device.iot(pulses, this);
        // it was at this point I realized i'm building this in the wrong
        //order oof

    }
    // operation instructions
    _operate(instr){
        if (!(instr & 0o400)) this._group1(instr);
        else if (!(instr & 0o001)) this._group2(instr);
        else this._group3(instr);
    }

    //group 1 order of stuff
    _group1(instr) {
        if (instr & 0o200) this.ac = 0; //cla
        if (instr & 0o100) this.l = 0; //cll
        if (instr & 0o040) this.ac ^= MASK; // cma
        if (instr & 0o020) this.l ^= 1; //cml
        if (instr & 0o001) {
            this.ac += 1;
            if (this.ac > MASK) {
                this.ac &= MASK;
                this.l ^= 1;
            }
        }

        const rotateRight = (instr & 0o010) !== 0;
        const rotateLeft = (instr & 0o004) !== 0;
        const twice = (instr & 0o002) !== 0;
        if (twice && !rotateRight && !rotateLeft) {
            this.ac = ((this.ac & 0o77) << 6) | (this.ac >> 6);
        } else if (rotateRight) {
            for (let i = 0; i < (twice ? 2 : 1); i++) {
                const newL = this.ac & 1;
                this.ac = (this.ac >> 1) | (this.l << 11);
                this.l = newL;
            }
        } else if (rotateLeft) {
            for (let i = 0; i < (twice ? 2 : 1); i++) {
                const newL = (this.ac >> 11) & 1;
                this.ac = ((this.ac << 1) | this.l) & MASK;
                this.l = newL;
            }
        }

    }
    // group 2 stuff
    _group2(instr) {
        const negative = (this.ac & 0o4000) !== 0;
        const zero = this.ac === 0;
        const sma = (instr & 0o100) !== 0;
        const sza = (instr & 0o040) !== 0;
        const snl = (instr & 0o020) !== 0;
        const reverse = (instr & 0o010) !== 0;

        const cond = (sma && negative) || (sza && zero) ||
        (snl && this.l === 1);
        if ( reverse ? !cond : cond) this.skip();

        if (instr & 0o200) this.ac = 0; //cla
        if (instr & 0o004) this.ac |= this.sr; //osr
        if (instr & 0o002) this.halted = true;    //hlt
    }
    // group 3 MQ registers
    _group3(instr) {
        if (instr & 0o056) {
            this._fault(`EAE instruction ${oct(instr)} not implemented`);
            return;
        }
        if (instr & 0o200) this.ac = 0;
        const oldMq = this.mq;
        if (instr & 0o020) {
            this.mq = this.ac;
            this.ac = 0;
        }
        if (instr & 0o100) this.ac |= oldMq;

    } 

    _fault(message) {
        this.halted = true;
        this.fault = message;
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { PDP8 };
else globalThis.PDP8 = PDP8;