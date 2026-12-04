const RENTAL_DAYS = 3;
const LATE_FEE_PER_DAY = 25;
const RENTAL_FEE = 50;
const toDay = (s) => Date.parse(s + 'T00:00:00Z') / 86400000;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
function dueDate(rentalDate, days = RENTAL_DAYS) {
  if (!Number.isInteger(days) || days < 1) throw new Error('Rental days must be at least 1');
  return new Date((toDay(rentalDate) + days) * 86400000).toISOString().slice(0, 10);
}
const lateFee = (due, returned) => Math.max(0, toDay(returned) - toDay(due)) * LATE_FEE_PER_DAY;
const statusOf = (rental, now = today()) => rental.actual_return_date ? 'Returned' : now > rental.due_date ? 'Overdue' : 'Ongoing';
module.exports = { RENTAL_FEE, today, dueDate, lateFee, statusOf };
