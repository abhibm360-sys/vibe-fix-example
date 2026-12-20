// All reads and writes go through here. Writes are queued one at a time and
// written atomically (temp file + rename), so concurrent requests can't lose data.
const fs = require('fs/promises');

function createStore(file) {
  let queue = Promise.resolve();

  async function read() {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err; // a corrupt file is a real error, not "no bookings"
    }
  }

  async function write(list) {
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(list, null, 2));
    await fs.rename(tmp, file);
  }

  // Run fn(list) with exclusive access; whatever it returns as `list` is saved.
  function update(fn) {
    const run = queue.then(async () => {
      const list = await read();
      const result = await fn(list);
      await write(result.list);
      return result.value;
    });
    queue = run.catch(() => {}); // keep the queue alive after a failed update
    return run;
  }

  return { read, update };
}

module.exports = { createStore };
