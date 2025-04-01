let isUpdateMode = false;

async function fetchMatchOrganInfo(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/match-organ-info?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#matchOrganTable tbody');
    tbody.innerHTML = '';
    data.forEach(entry => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${entry.match_id}</td>
        <td>${entry.organ_id}</td>
        <td>${entry.bank_id}</td>
        <td>${entry.compatibility}</td>
        <td>
          <button onclick="prefillMatchOrganForm(${entry.match_id})">Update</button>
          <button onclick="deleteMatchOrgan(${entry.match_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch match-organ-info:', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchMatchOrganInfo(p));
    container.appendChild(btn);
  }
}

async function assignOrgan(event) {
  event.preventDefault();

  const payload = {
    match_id: document.getElementById('matchId').value,
    organ_id: document.getElementById('organId').value,
    bank_id: document.getElementById('bankId').value,
    compatibility: document.getElementById('compatibility').value
  };

  const endpoint = isUpdateMode ? '/update-match-organ' : '/assign-organ';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await res.json();
    document.getElementById('assignMsg').textContent = result.success
      ? (isUpdateMode ? 'Updated!' : 'Organ assigned!')
      : 'Operation failed.';

    if (result.success) {
      fetchMatchOrganInfo();
      document.getElementById('assignOrganForm').reset();
      isUpdateMode = false;
      document.querySelector('#assignOrganForm button').textContent = 'Assign';
    }
  } catch (err) {
    document.getElementById('assignMsg').textContent = 'Server error.';
  }
}

function prefillMatchOrganForm(matchId) {
  fetch(`/match-organ-info/${matchId}`)
    .then(res => res.json())
    .then(entry => {
      document.getElementById('matchId').value = entry.match_id;
      document.getElementById('organId').value = entry.organ_id;
      document.getElementById('bankId').value = entry.bank_id;
      document.getElementById('compatibility').value = entry.compatibility;

      isUpdateMode = true;
      document.querySelector('#assignOrganForm button').textContent = 'Update';
    });
}

async function deleteMatchOrgan(matchId) {
  if (!confirm('Are you sure you want to delete this assignment?')) return;

  try {
    const res = await fetch(`/delete-match-organ/${matchId}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) {
      fetchMatchOrganInfo();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
  }
}

window.onload = () => {
  fetchMatchOrganInfo();
  document.getElementById('assignOrganForm').addEventListener('submit', assignOrgan);
};
