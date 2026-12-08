// Colour map: status -> badge colour class.
const STATUS_COLORS = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_COLORS[status]}`}>{status}</span>;
}
