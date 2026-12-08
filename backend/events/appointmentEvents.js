const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// One shared instance: the controller emits on it and the listener subscribes to it.
module.exports = new AppointmentEvents();
