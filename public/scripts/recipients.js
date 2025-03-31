// recipients.js

async function fetchRecipients(page = 1, pageSize = 10) {
  try {
    const res = await fetch(`/recipients?page=${page}&limit=${pageSize}`);
    const { data, totalPages } = await res.json();

    const tbody = document.querySelector('#recipientTable tbody');
    tbody.innerHTML = '';
    data.forEach(r => {
      const row = tbody.insertRow();
      row.innerHTML = `
        <td>${r.name}</td>
        <td>${r.age}</td>
        <td>${r.contact}</td>
        <td>${r.sex}</td>
        <td>${r.organs_required}</td>
        <td>${r.blood_group}</td>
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
    name: document.getElementById('name').value,
    age: document.getElementById('age').value,
    contact: document.getElementById('contact').value,
    sex: document.getElementById('sex').value,
    organs_required: document.getElementById('organsRequired').value,
    blood_group: document.getElementById('bloodGroup').value
  };

  try {
    const res = await fetch('/insert-recipient', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipient)
    });

    const result = await res.json();
    document.getElementById('addRecipientMsg').textContent = result.success ? 'Recipient added!' : 'Insert failed.';
    if (result.success) {
      fetchRecipients();
      document.getElementById('addRecipientForm').reset();
    }
  } catch (err) {
    document.getElementById('addRecipientMsg').textContent = 'Server error.';
  }
}

window.onload = () => {
  fetchRecipients();
  document.getElementById('addRecipientForm').addEventListener('submit', addRecipient);
};
