let isUpdateMode = false;

async function fetchOrgans(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/organs?page=${page}&limit=${pageSize}`);
    if (!res.ok) throw new Error(`Failed to fetch organs: ${res.status} ${res.statusText}`);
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
        <td>
          <button onclick="prefillOrganForm(${o.organ_id}, ${o.bank_id})">Update</button>
          <button onclick="deleteOrgan(${o.organ_id}, ${o.bank_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Error during fetchOrgans():', err);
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
    organ_id: document.getElementById('organId')?.value || null,
    organ_type: document.getElementById('organType').value,
    bank_id: document.getElementById('bankId').value,
    temperature: document.getElementById('temperature').value,
    storage_date: document.getElementById('storageDate').value,
    expiry_date: document.getElementById('expiryDate').value
  };

  const endpoint = isUpdateMode ? '/update-organ' : '/insert-organ';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(organ)
    });

    const result = await res.json();
    console.log(`Response from ${endpoint}:`, result);

    document.getElementById('addOrganMsg').textContent = result.success
      ? (isUpdateMode ? 'Organ updated!' : 'Organ stored!')
      : `Operation failed: ${result.error || 'Unknown error'}`;

    if (result.success) {
      fetchOrgans();
      document.getElementById('addOrganForm').reset();
      isUpdateMode = false;
      document.querySelector('#addOrganForm button').textContent = 'Store Organ';
    }
  } catch (err) {
    console.error(`Error during ${endpoint}:`, err);
    document.getElementById('addOrganMsg').textContent = 'Server error.';
  }
}

function prefillOrganForm(organId, bankId) {
  fetch(`/organs/${bankId}/${organId}`)
    .then(res => {
      if (!res.ok) throw new Error(`Failed to fetch organ: ${res.status}`);
      return res.json();
    })
    .then(o => {
      if (!document.getElementById('organId')) {
        const hiddenInput = document.createElement('input');
        hiddenInput.type = 'hidden';
        hiddenInput.id = 'organId';
        hiddenInput.value = o.organ_id;
        document.getElementById('addOrganForm').appendChild(hiddenInput);
      } else {
        document.getElementById('organId').value = o.organ_id;
      }

      document.getElementById('organType').value = o.organ_type;
      document.getElementById('bankId').value = o.bank_id;
      document.getElementById('temperature').value = o.temperature;
      document.getElementById('storageDate').value = o.storage_date;
      document.getElementById('expiryDate').value = o.expiry_date;

      isUpdateMode = true;
      document.querySelector('#addOrganForm button').textContent = 'Update Organ';
    })
    .catch(err => console.error('Error in prefillOrganForm:', err));
}

async function deleteOrgan(organId, bankId) {
  if (!confirm('Are you sure you want to delete this organ record?')) return;

  try {
    const res = await fetch(`/delete-organ/${bankId}/${organId}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    console.log('Delete response:', result);
    if (result.success) {
      fetchOrgans();
    } else {
      alert('Delete failed: ' + (result.error || 'Unknown error'));
    }
  } catch (err) {
    console.error('Error during deleteOrgan:', err);
    alert('Server error.');
  }
}

window.onload = () => {
  fetchOrgans();
  document.getElementById('addOrganForm').addEventListener('submit', addOrgan);
};
