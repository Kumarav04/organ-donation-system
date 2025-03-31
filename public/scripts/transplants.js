// transplants.js

async function fetchTransplants(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/transplants?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#transplantTable tbody');
      tbody.innerHTML = '';
      data.forEach(t => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${t.transplant_id}</td>
          <td>${t.match_id}</td>
          <td>${t.hospital_id}</td>
          <td>${t.date}</td>
          <td>${t.status}</td>
        `;
      });
  
      renderPaginationControls(page, totalPages);
    } catch (err) {
      console.error('Failed to fetch transplants:', err);
    }
  }
  
  function renderPaginationControls(currentPage, totalPages) {
    const container = document.getElementById('paginationControls');
    container.innerHTML = '';
  
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.textContent = p;
      if (p === currentPage) btn.disabled = true;
      btn.addEventListener('click', () => fetchTransplants(p));
      container.appendChild(btn);
    }
  }
  
  async function recordTransplant(event) {
    event.preventDefault();
  
    const transplant = {
      match_id: document.getElementById('matchId').value,
      hospital_id: document.getElementById('hospitalId').value,
      date: document.getElementById('date').value,
      status: document.getElementById('status').value
    };
  
    try {
      const res = await fetch('/record-transplant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transplant)
      });
  
      const result = await res.json();
      document.getElementById('transplantMsg').textContent = result.success ? 'Transplant recorded!' : 'Insert failed.';
      if (result.success) {
        fetchTransplants();
        document.getElementById('recordTransplantForm').reset();
      }
    } catch (err) {
      document.getElementById('transplantMsg').textContent = 'Server error.';
    }
  }
  
  window.onload = () => {
    fetchTransplants();
    document.getElementById('recordTransplantForm').addEventListener('submit', recordTransplant);
  };