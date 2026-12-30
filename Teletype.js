class Teletype {
    constructor({ onOutput = () => {} } = {}) {
        this.onOutput = onOutput;
        this.ready = true;
    }

    attachTo(bus) {
        bus.attachDevice(0o4, this);
    }

    iot(pulses, cpu) {
        if (pulses & 1) {
            if (this.ready) cpu.skip();
            return;
        }
        if (pulses & 6) {
            this.ready = true;
            this.onOutput(String.fromCharCode(cpu.ac & 0o377));
        }
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { Teletype };
else globalThis.Teletype = Teletype;