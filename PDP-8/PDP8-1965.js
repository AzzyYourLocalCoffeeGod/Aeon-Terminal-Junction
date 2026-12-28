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

