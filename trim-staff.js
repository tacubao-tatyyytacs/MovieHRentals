const mongoose = require('mongoose');
const connect = require('./config/db');
const { Staff, Rental } = require('./models');

const keep = [601, 602, 603, 607];
const clerk = 603;

(async () => {
  await connect();
  if (await Staff.countDocuments({ staff_id: { $in: keep } }) !== keep.length) throw new Error('The four accounts were not all found. Nothing was changed.');
  const moved = await Rental.updateMany({ staff_id: { $nin: keep } }, { $set: { staff_id: clerk } });
  const removed = await Staff.deleteMany({ staff_id: { $nin: keep } });
  console.log('Rentals moved to the Clerk: ' + moved.modifiedCount);
  console.log('Staff accounts removed: ' + removed.deletedCount);
  console.log('Staff left: ' + await Staff.countDocuments());
})()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
