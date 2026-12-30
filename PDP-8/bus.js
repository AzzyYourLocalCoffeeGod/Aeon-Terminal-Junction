'use strict';

class Bus {
    constructor({ wordBits = 12, size = 4096 } = {}) {
        this.wordBits = wordBits;
        this.mask = (1 << wordBits) - 1;
        this.memory = new Array(size).fill(0);
        this.devices = new Map();
    }

    read(address) {
        return this.memory[address & this.mask] & this.mask;
    }

    write(address, value) {
        this.memory[address & this.mask] = value & this.mask;
    }

    load(address, words) {
        words.forEach((word, offset) => this.write(address + offset, word));
    }

    attachDevice(deviceCode, device) {
        this.devices.set(deviceCode, device);
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Bus };
else globalThis.Bus = Bus;
