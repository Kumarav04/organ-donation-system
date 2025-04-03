let isUpdateMode = false;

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
        <td>
          <button onclick="prefillBankForm(${b.bank_id})">Update</button>
          <button onclick="deleteBank(${b.bank_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch banks:', err);
  }
}

async function addBank(event) {
  event.preventDefault();

  const bank = {
    bank_id: document.getElementById('bankId').value,
    name: document.getElementById('name').value,
    location: document.getElementById('location').value,
    available_organs: document.getElementById('availableOrgans').value
  };

  const endpoint = isUpdateMode ? '/update-bank' : '/insert-bank';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bank)
    });

    const result = await res.json();
    document.getElementById('addBankMsg').textContent = result.success
      ? (isUpdateMode ? 'Bank updated!' : 'Bank added!')
      : 'Operation failed.';

    if (result.success) {
      fetchBanks();
      document.getElementById('addBankForm').reset();
      isUpdateMode = false;
      document.querySelector('#addBankForm button').textContent = 'Add Bank';
    }
  } catch (err) {
    document.getElementById('addBankMsg').textContent = 'Server error.';
  }
}

function prefillBankForm(id) {
  fetch(`/banks/${id}`)
    .then(res => res.json())
    .then(b => {
      document.getElementById('bankId').value = b.bank_id;
      document.getElementById('name').value = b.name;
      document.getElementById('location').value = b.location;
      document.getElementById('availableOrgans').value = b.available_organs;

      isUpdateMode = true;
      document.querySelector('#addBankForm button').textContent = 'Update Bank';
    });
}

async function deleteBank(id) {
  if (!confirm('Are you sure you want to delete this bank?')) return;

  try {
    const res = await fetch(`/delete-bank/${id}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) {
      fetchBanks();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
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

async function fetchCompleteBanks() {
  try {
    const res = await fetch('/complete-organ-banks');
    const { success, data } = await res.json();

    const tbody = document.querySelector('#completeBanksTable tbody');
    tbody.innerHTML = '';

    if (!success || data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="1">No fully stocked banks found.</td></tr>';
      return;
    }

    data.forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${row.bank_id}</td>`;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Error fetching complete banks:', err);
  }
}



window.onload = () => {
  fetchBanks();
  document.getElementById('addBankForm').addEventListener('submit', addBank);
};
