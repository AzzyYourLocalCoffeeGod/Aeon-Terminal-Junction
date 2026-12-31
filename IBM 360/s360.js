'use strict';

/**
 * IBM System/360 core (1964): 8-bit bytes, 32-bit GPRs, 24-bit addressing.
 *
 * State:
 *   gpr[0..15] : 16 signed 32-bit general-purpose registers (Int32Array)
 *   pc         : 24-bit instruction address (part of the 64-bit PSW)
 *   cc         : 2-bit condition code (0=eq/zero, 1=low/minus, 2=high/plus, 3=overflow)
 *
 * Instruction lengths (determined by top 2 bits of opcode byte):
 *   0b00       -> 2 bytes (RR: Register-to-Register)
 *   0b01, 0b10 -> 4 bytes (RX, RS, SI)
 *   0b11       -> 6 bytes (SS: Storage-to-Storage)
 */

const ADDR_MASK = 0x00FFFFFF; // 24-bit address space (16 whole MB capacity wow)
const hex (n, w = 8) => (n >>> 0).toString(16).toUpperCase().padStart(w, '0');

class S360Bus {
    constructor(size = 65536) { //64KB default for small model
        this.mem = new Uint8Array(size);
        this.view = new DataView(this.mem.buffer);

    }

    read8(addr) {
        return this.mem[addr & ADDR_MASK];
    }

    write8(addr, val) {
        this.mem[addr & ADDR_MASK] = val & 0xFF;
    }

    /* System/360 is strictly Big-Endian (false = big-endian in DataView)
    Big-endian is a byte-ordering format where a computer stores the most 
    significant byte (the "big end") of multi-byte data at the lowest memory address,
    matching how people usually read numbers left to right. -GeeksforGeeks descriptiion*/

    read16(addr) {
        return this.view.getUint16(addr & ADDR_MASK, false);
    }
    write16(addr, val) {
        this.view.setUint16(addr & ADDR_MASK, val & 0xFFFF, false);

    }
    read32(addr){
        return this.view.getInt32(addr & ADDR_MASK, false);
    }
    write32(addr, val) {
        this.view.setInt32(addr & ADDR_MASK, val | 0, false);
    }

    load(startAddr, bytes) {
        bytes.forEach((b, i) => this.write8(startAddr + i, b));
    }
}

class System360 {
    constructor(bus) {
        this.bus = bus;
        this.gpr = new Int32Array(16);
        this.reset();
    }

    reset() {
        this.gpr.fill(0);
        this.pc = 0x000000;
        this.cc = 0; //condition (0..3)
        this.halted = false;
        this.fault = null;
        this.instructionCount = 0;
    }

    
}