async function fetchMatches() {
  try {
    const res = await fetch('/matches');
    if (!res.ok) throw new Error('Failed to fetch matches');

    const { data } = await res.json();
    const tbody = document.querySelector('#matchTable tbody');
    const message = document.getElementById('matchMessage');

    tbody.innerHTML = '';
    message.textContent = '';

    if (data.length === 0) {
      message.textContent = 'No matches found.';
      return;
    }

    data.forEach(match => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${match.match_id}</td>
        <td>${match.donor_id}</td>
        <td>${match.donor_name}</td>
        <td>${match.recipient_id}</td>
        <td>${match.recipient_name}</td>
        <td>${match.organ_type}</td>
        <td>${match.blood_group}</td>
      `;
    });
  } catch (err) {
    console.error('Error fetching matches:', err);
    document.getElementById('matchMessage').textContent = 'Server error while fetching matches.';
  }
}

window.onload = fetchMatches;
