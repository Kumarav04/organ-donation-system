let isUpdateMode = false;

async function fetchRecipients(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/recipients?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#recipientTable tbody');
    tbody.innerHTML = '';
    data.forEach(r => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${r.recipient_id}</td>
        <td>${r.name}</td>
        <td>${r.age}</td>
        <td>${r.contact}</td>
        <td>${r.sex}</td>
        <td>${r.organs_required}</td>
        <td>${r.blood_group}</td>
        <td>
          <button onclick="prefillRecipient(${r.recipient_id})">Update</button>
          <button onclick="deleteRecipient(${r.recipient_id})">Delete</button>
        </td>
      `;
    });

    renderPaginationControls(page, totalPages);
  } catch (err) {
    console.error('Failed to fetch recipients:', err);
  }
}

function renderPaginationControls(currentPage, totalPages) {
  const container = document.getElementById('paginationControls');
  container.innerHTML = '';

  for (let p = 1; p <= totalPages; p++) {
    const btn = document.createElement('button');
    btn.textContent = p;
    if (p === currentPage) btn.disabled = true;
    btn.addEventListener('click', () => fetchRecipients(p));
    container.appendChild(btn);
  }
}

async function addRecipient(event) {
  event.preventDefault();

  const recipient = {
    recipient_id: document.getElementById('recipientId').value,
    name: document.getElementById('name').value,
    age: document.getElementById('age').value,
    contact: document.getElementById('contact').value,
    sex: document.getElementById('sex').value,
    organs_required: document.getElementById('organsRequired').value,
    blood_group: document.getElementById('bloodGroup').value
  };

  const endpoint = isUpdateMode ? '/update-recipient' : '/insert-recipient';

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipient)
    });

    const result = await res.json();
    document.getElementById('addRecipientMsg').textContent = result.success
      ? (isUpdateMode ? 'Recipient updated!' : 'Recipient added!')
      : 'Operation failed.';

    if (result.success) {
      fetchRecipients();
      document.getElementById('addRecipientForm').reset();
      isUpdateMode = false;
      document.querySelector('#addRecipientForm button').textContent = 'Add Recipient';
    }
  } catch (err) {
    document.getElementById('addRecipientMsg').textContent = 'Server error.';
  }
}

function prefillRecipient(id) {
  fetch(`/recipients/${id}`)
    .then(res => res.json())
    .then(r => {
      document.getElementById('recipientId').value = r.recipient_id;
      document.getElementById('name').value = r.name;
      document.getElementById('age').value = r.age;
      document.getElementById('contact').value = r.contact;
      document.getElementById('sex').value = r.sex;
      document.getElementById('organsRequired').value = r.organs_required;
      document.getElementById('bloodGroup').value = r.blood_group;

      isUpdateMode = true;
      document.querySelector('#addRecipientForm button').textContent = 'Update Recipient';
    });
}

async function deleteRecipient(id) {
  if (!confirm('Are you sure you want to delete this recipient?')) return;

  try {
    const res = await fetch(`/delete-recipient/${id}`, { method: 'DELETE' });
    const result = await res.json();
    if (result.success) {
      fetchRecipients();
    } else {
      alert('Delete failed.');
    }
  } catch (err) {
    alert('Server error.');
  }
}

async function fetchRecipientCount() {
  try {
    const res = await fetch('/recipient-count');
    const data = await res.json();

    const countTableBody = document.querySelector('#recipientCountTable tbody');
    countTableBody.innerHTML = '';

    data.forEach(r => {
      const row = countTableBody.insertRow();
      row.innerHTML = `
        <td>${r.blood_group}</td>
        <td>${r.total_recipients}</td>
      `;
    });
  } catch (err) {
    console.error('Failed to fetch recipient count:', err);
  }
}

window.onload = () => {
  fetchRecipients();
  fetchRecipientCount();
  document.getElementById('addRecipientForm').addEventListener('submit', addRecipient);
};





