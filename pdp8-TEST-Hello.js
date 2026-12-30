'use strict';

const { Bus } = require('./PDP-8/bus');
const { PDP8 } = require('./PDP-8/pdp8');
const { Teletype } = require('./Teletype');

const bus = new Bus({ wordBits: 12, size: 4096 });
const tty = new Teletype({ onOutput: (ch) => process.stdout.write(ch) });
tty.attachTo(bus);
const cpu = new PDP8(bus);

bus.load(0o300, [...'Hello from 1965!\r\n'].map((c) => c.charCodeAt(0)));
bus.write(0o10, 0o277);

bus.load(0o200, [
    0o7200,
    0o1410,
    0o7450,
    0o7402,
    0o6046,
    0o6041,
    0o5205,
    0o5200,
]);

cpu.run();
console.log(`\nHalted after ${cpu.instructionCount} instructions. ${cpu}`);
