// receives.js

async function fetchReceives(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/receives?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#receivesTable tbody');
      tbody.innerHTML = '';
      data.forEach(entry => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${entry.transplant_id}</td>
          <td>${entry.recipient_id}</td>
        `;
      });
  
      renderPaginationControls(page, totalPages);
    } catch (err) {
      console.error('Failed to fetch receives:', err);
    }
  }
  
  function renderPaginationControls(currentPage, totalPages) {
    const container = document.getElementById('paginationControls');
    container.innerHTML = '';
  
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.textContent = p;
      if (p === currentPage) btn.disabled = true;
      btn.addEventListener('click', () => fetchReceives(p));
      container.appendChild(btn);
    }
  }
  
  async function linkRecipient(event) {
    event.preventDefault();
  
    const link = {
      transplant_id: document.getElementById('transplantId').value,
      recipient_id: document.getElementById('recipientId').value
    };
  
    try {
      const res = await fetch('/link-recipient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(link)
      });
  
      const result = await res.json();
      document.getElementById('linkMsg').textContent = result.success ? 'Link added!' : 'Insert failed.';
      if (result.success) {
        fetchReceives();
        document.getElementById('linkRecipientForm').reset();
      }
    } catch (err) {
      document.getElementById('linkMsg').textContent = 'Server error.';
    }
  }
  
  window.onload = () => {
    fetchReceives();
    document.getElementById('linkRecipientForm').addEventListener('submit', linkRecipient);
  };