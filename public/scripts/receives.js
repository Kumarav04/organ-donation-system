let isUpdateMode = false;
let originalKey = null;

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
        <td>
          <button onclick="prefillLinkForm(${entry.transplant_id}, ${entry.recipient_id})">Update</button>
          <button onclick="deleteLink(${entry.transplant_id}, ${entry.recipient_id})">Delete</button>
        </td>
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

  const transplant_id = document.getElementById('transplantId').value;
  const recipient_id = document.getElementById('recipientId').value;

  const link = { transplant_id, recipient_id };

  const endpoint = isUpdateMode ? '/update-receive' : '/link-recipient';

  const payload = isUpdateMode ? { ...link, original_transplant_id: originalKey.transplant_id, original_recipient_id: originalKey.recipient_id } : link;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const result = await res.json();
    document.getElementById('linkMsg').textContent = result.success
      ? (isUpdateMode ? 'Link updated!' : 'Link added!')
      : 'Operation failed.';

    if (result.success) {
      fetchReceives();
      document.getElementById('linkRecipientForm').reset();
      isUpdateMode = false;
      originalKey = null;
      document.querySelector('#linkRecipientForm button').textContent = 'Link';
    }
  } catch (err) {
    document.getElementById('linkMsg').textContent = 'Server error.';
  }
}

function prefillLinkForm(transplant_id, recipient_id) {
  document.getElementById('transplantId').value = transplant_id;
  document.getElementById('recipientId').value = recipient_id;
  originalKey = { transplant_id, recipient_id };
  isUpdateMode = true;
  document.querySelector('#linkRecipientForm button').textContent = 'Update Link';
}

async function deleteLink(transplant_id, recipient_id) {
  if (!confirm('Are you sure you want to delete this link?')) return;

  try {
    const res = await fetch(`/delete-receive/${transplant_id}/${recipient_id}`, {
      method: 'DELETE'
    });
    const result = await res.json();
    if (result.success) fetchReceives();
    else alert('Delete failed.');
  } catch (err) {
    alert('Server error.');
  }
}

window.onload = () => {
  fetchReceives();
  document.getElementById('linkRecipientForm').addEventListener('submit', linkRecipient);
};
