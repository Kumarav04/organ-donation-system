// matching.js

async function fetchMatches(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/matches?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#matchTable tbody');
      tbody.innerHTML = '';
      data.forEach(m => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${m.match_id}</td>
          <td>${m.donor_id}</td>
          <td>${m.recipient_id}</td>
          <td>${m.organ_type}</td>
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
  
  window.onload = () => {
    fetchMatches();
  };
  