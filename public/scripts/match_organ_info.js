// match_organ_info.js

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
  
    try {
      const res = await fetch('/assign-organ', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
  
      const result = await res.json();
      document.getElementById('assignMsg').textContent = result.success ? 'Organ assigned!' : 'Insert failed.';
      if (result.success) {
        fetchMatchOrganInfo();
        document.getElementById('assignOrganForm').reset();
      }
    } catch (err) {
      document.getElementById('assignMsg').textContent = 'Server error.';
    }
  }
  
  window.onload = () => {
    fetchMatchOrganInfo();
    document.getElementById('assignOrganForm').addEventListener('submit', assignOrgan);
  };