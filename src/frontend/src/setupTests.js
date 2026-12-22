import '@testing-library/jest-dom';

// jsdom nu implementează ferestrele <dialog>.
HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
HTMLDialogElement.prototype.close = function close() { this.open = false; };
