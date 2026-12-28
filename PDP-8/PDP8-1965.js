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

    skip() {
        
    }
}