let isUpdateMode = false;

async function fetchMatches(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/matches?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#matchTable tbody');
    tbody.innerHTML = '';
    data.forEach(m => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${m.MATCH_ID}</td>
        <td>${m.DONOR_ID}</td>
        <td>${m.RECIPIENT_ID}</td>
        <td>${m.ORGAN_TYPE}</td>
        <td>
          <button onclick="prefillMatchForm(${m.MATCH_ID})">Update</button>
          <button onclick="deleteMatch(${m.MATCH_ID})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch matches:', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchMatches(p));
    container.appendChild(btn);
  }
}

async function generateMatches() {
  try {
    const res = await fetch('/generate-matches', { method: 'POST' });
    const result = await res.json();
    document.getElementById('matchMsg').textContent = result.success ? 'Matching completed!' : 'Matching failed.';
    if (result.success) fetchMatches();
  } catch (err) {
    document.getElementById('matchMsg').textContent = 'Server error during matching.';
  }
}

async function submitMatch(event) {
  event.preventDefault();

  const match = {
    match_id: document.getElementById('matchId').value,
    donor_id: document.getElementById('donorId').value,
    recipient_id: document.getElementById('recipientId').value,
    organ_type: document.getElementById('organType').value
  };

  const endpoint = isUpdateMode ? '/update-match' : '/insert-match';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(match)
    });

    const result = await res.json();
    document.getElementById('matchFormMsg').textContent = result.success
      ? (isUpdateMode ? 'Match updated!' : 'Match added!')
      : 'Operation failed.';

    if (result.success) {
      fetchMatches();
      document.getElementById('matchForm').reset();
      isUpdateMode = false;
      document.querySelector('#matchForm button').textContent = 'Add Match';
    }
  } catch (err) {
    document.getElementById('matchFormMsg').textContent = 'Server error.';
  }
}

function prefillMatchForm(matchId) {
  fetch(`/matches/${matchId}`)
    .then(res => res.json())
    .then(m => {
      document.getElementById('matchId').value = m.MATCH_ID;
      document.getElementById('donorId').value = m.DONOR_ID;
      document.getElementById('recipientId').value = m.RECIPIENT_ID;
      document.getElementById('organType').value = m.ORGAN_TYPE;

      isUpdateMode = true;
      document.querySelector('#matchForm button').textContent = 'Update Match';
    });
}

async function deleteMatch(matchId) {
  if (!confirm('Are you sure you want to delete this match?')) return;

  try {
    const res = await fetch(`/delete-match/${matchId}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) fetchMatches();
    else alert('Delete failed.');
  } catch (err) {
    alert('Server error.');
  }
}

window.onload = () => {
  fetchMatches();
  document.getElementById('matchForm').addEventListener('submit', submitMatch);
};

//let isUpdateMode = false;
//
//async function fetchMatches(page = 1, pageSize = 10) {
//  try {
//    const res = await fetch(`/matches?page=${page}&limit=${pageSize}`);
//    const { data, totalPages } = await res.json();
//
//    const tbody = document.querySelector('#matchTable tbody');
//    tbody.innerHTML = '';
//    data.forEach(m => {
//      const row = tbody.insertRow();
//      row.innerHTML = `
//        <td>${m.match_id}</td>
//        <td>${m.donor_id}</td>
//        <td>${m.recipient_id}</td>
//        <td>${m.organ_type}</td>
//        <td>
//          <button onclick="prefillMatchForm(${m.match_id})">Update</button>
//          <button onclick="deleteMatch(${m.match_id})">Delete</button>
//        </td>
//      `;
//    });
//
//    renderPaginationControls(page, totalPages);
//  } catch (err) {
//    console.error('Failed to fetch matches:', err);
//  }
//}
//
//function renderPaginationControls(currentPage, totalPages) {
//  const container = document.getElementById('paginationControls');
//  container.innerHTML = '';
//
//  for (let p = 1; p <= totalPages; p++) {
//    const btn = document.createElement('button');
//    btn.textContent = p;
//    if (p === currentPage) btn.disabled = true;
//    btn.addEventListener('click', () => fetchMatches(p));
//    container.appendChild(btn);
//  }
//}
//
//async function generateMatches() {
//  try {
//    const res = await fetch('/generate-matches', { method: 'POST' });
//    const result = await res.json();
//    document.getElementById('matchMsg').textContent = result.success ? 'Matching completed!' : 'Matching failed.';
//    if (result.success) fetchMatches();
//  } catch (err) {
//    document.getElementById('matchMsg').textContent = 'Server error during matching.';
//  }
//}
//
//async function submitMatch(event) {
//  event.preventDefault();
//
//  const match = {
//    match_id: document.getElementById('matchId').value,
//    donor_id: document.getElementById('donorId').value,
//    recipient_id: document.getElementById('recipientId').value,
//    organ_type: document.getElementById('organType').value
//  };
//
//  const endpoint = isUpdateMode ? '/update-match' : '/insert-match';
//
//  try {
//    const res = await fetch(endpoint, {
//      method: 'POST',
//      headers: { 'Content-Type': 'application/json' },
//      body: JSON.stringify(match)
//    });
//
//    const result = await res.json();
//    document.getElementById('matchFormMsg').textContent = result.success
//      ? (isUpdateMode ? 'Match updated!' : 'Match added!')
//      : 'Operation failed.';
//
//    if (result.success) {
//      fetchMatches();
//      document.getElementById('matchForm').reset();
//      isUpdateMode = false;
//      document.querySelector('#matchForm button').textContent = 'Add Match';
//    }
//  } catch (err) {
//    document.getElementById('matchFormMsg').textContent = 'Server error.';
//  }
//}
//
//function prefillMatchForm(matchId) {
//  fetch(`/matches/${matchId}`)
//    .then(res => res.json())
//    .then(m => {
//      document.getElementById('matchId').value = m.match_id;
//      document.getElementById('donorId').value = m.donor_id;
//      document.getElementById('recipientId').value = m.recipient_id;
//      document.getElementById('organType').value = m.organ_type;
//
//      isUpdateMode = true;
//      document.querySelector('#matchForm button').textContent = 'Update Match';
//    });
//}
//
//async function deleteMatch(matchId) {
//  if (!confirm('Are you sure you want to delete this match?')) return;
//
//  try {
//    const res = await fetch(`/delete-match/${matchId}`, {
//      method: 'DELETE'
//    });
//    const result = await res.json();
//    if (result.success) fetchMatches();
//    else alert('Delete failed.');
//  } catch (err) {
//    alert('Server error.');
//  }
//}
//
//window.onload = () => {
//  fetchMatches();
//  document.getElementById('matchForm').addEventListener('submit', submitMatch);
//};
