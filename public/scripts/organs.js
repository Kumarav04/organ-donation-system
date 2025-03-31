// organs.js

async function fetchOrgans(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/organs?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#organTable tbody');
      tbody.innerHTML = '';
      data.forEach(o => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${o.organ_id}</td>
          <td>${o.organ_type}</td>
          <td>${o.bank_id}</td>
          <td>${o.temperature}°C</td>
          <td>${o.storage_date}</td>
          <td>${o.expiry_date}</td>
        `;
      });
  
      renderPaginationControls(page, totalPages);
    } catch (err) {
      console.error('Failed to fetch organs:', err);
    }
  }
  
  function renderPaginationControls(currentPage, totalPages) {
    const container = document.getElementById('paginationControls');
    container.innerHTML = '';
  
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.textContent = p;
      if (p === currentPage) btn.disabled = true;
      btn.addEventListener('click', () => fetchOrgans(p));
      container.appendChild(btn);
    }
  }
  
  async function addOrgan(event) {
    event.preventDefault();
  
    const organ = {
      organ_type: document.getElementById('organType').value,
      bank_id: document.getElementById('bankId').value,
      temperature: document.getElementById('temperature').value,
      storage_date: document.getElementById('storageDate').value,
      expiry_date: document.getElementById('expiryDate').value
    };
  
    try {
      const res = await fetch('/insert-organ', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(organ)
      });
  
      const result = await res.json();
      document.getElementById('addOrganMsg').textContent = result.success ? 'Organ stored!' : 'Insert failed.';
      if (result.success) {
        fetchOrgans();
        document.getElementById('addOrganForm').reset();
      }
    } catch (err) {
      document.getElementById('addOrganMsg').textContent = 'Server error.';
    }
  }
  
  window.onload = () => {
    fetchOrgans();
    document.getElementById('addOrganForm').addEventListener('submit', addOrgan);
  };
  