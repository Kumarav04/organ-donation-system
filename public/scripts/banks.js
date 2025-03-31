// banks.js

async function fetchBanks(page = 1, pageSize = 10) {
    try {
      const res = await fetch(`/banks?page=${page}&limit=${pageSize}`);
      const { data, totalPages } = await res.json();
  
      const tbody = document.querySelector('#bankTable tbody');
      tbody.innerHTML = '';
      data.forEach(b => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${b.bank_id}</td>
          <td>${b.name}</td>
          <td>${b.location}</td>
          <td>${b.available_organs}</td>
          <td><button onclick="viewStoredOrgans(${b.bank_id})">View</button></td>
          <td><button onclick="showSendReceiveForm(${b.bank_id})">Log Transfer</button></td>
        `;
      });
  
      renderPaginationControls(page, totalPages);
    } catch (err) {
      console.error('Failed to fetch banks:', err);
    }
  }
  
  function renderPaginationControls(currentPage, totalPages) {
    const container = document.getElementById('paginationControls');
    container.innerHTML = '';
  
    for (let p = 1; p <= totalPages; p++) {
      const btn = document.createElement('button');
      btn.textContent = p;
      if (p === currentPage) btn.disabled = true;
      btn.addEventListener('click', () => fetchBanks(p));
      container.appendChild(btn);
    }
  }
  
  async function addBank(event) {
    event.preventDefault();
  
    const bank = {
      name: document.getElementById('name').value,
      location: document.getElementById('location').value,
      available_organs: document.getElementById('availableOrgans').value
    };
  
    try {
      const res = await fetch('/insert-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bank)
      });
  
      const result = await res.json();
      document.getElementById('addBankMsg').textContent = result.success ? 'Bank added!' : 'Insert failed.';
      if (result.success) {
        fetchBanks();
        document.getElementById('addBankForm').reset();
      }
    } catch (err) {
      document.getElementById('addBankMsg').textContent = 'Server error.';
    }
  }
  
  async function viewStoredOrgans(bankId) {
    try {
      const res = await fetch(`/banks/${bankId}/stored-organs`);
      const { organs } = await res.json();
  
      const tbody = document.querySelector('#storedOrgansTable tbody');
      tbody.innerHTML = '';
      organs.forEach(o => {
        const row = tbody.insertRow();
        row.innerHTML = `
          <td>${o.organ_id}</td>
          <td>${o.organ_type}</td>
          <td>${o.temperature} °C</td>
          <td>${o.storage_date}</td>
          <td>${o.expiry_date}</td>
        `;
      });
  
      document.getElementById('organStoreModal').style.display = 'block';
    } catch (err) {
      alert('Failed to load stored organs.');
    }
  }
  
  function showSendReceiveForm(bankId) {
    const hospitalId = prompt('Enter Hospital ID:');
    const date = prompt('Enter Date (YYYY-MM-DD):');
    const type = prompt('Type (Send/Receive):');
  
    if (!hospitalId || !date || !type) return;
  
    const payload = {
      bank_id: bankId,
      hospital_id: hospitalId,
      date,
      type
    };
  
    fetch('/log-bank-transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(res => res.json())
      .then(result => {
        alert(result.success ? 'Transfer logged!' : 'Logging failed.');
      })
      .catch(() => alert('Server error.'));
  }
  
  window.onload = () => {
    fetchBanks();
    document.getElementById('addBankForm').addEventListener('submit', addBank);
  };
  