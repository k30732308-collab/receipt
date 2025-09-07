let db;

// Open (or create) database
const request = indexedDB.open('ReceiptDB', 1);

request.onupgradeneeded = (event) => {
    db = event.target.result;
    const store = db.createObjectStore('receipts', { keyPath: 'id', autoIncrement: true });
    store.createIndex('date', 'date', { unique: false });
};

request.onsuccess = (event) => {
    db = event.target.result;
    console.log('IndexedDB ready');
};

request.onerror = (event) => {
    console.error('IndexedDB error:', event.target.errorCode);
};


const addItemBtn = document.getElementById('addItem');
const receiptTableBody = document.querySelector('#receiptTable tbody');
const grandTotalEl = document.getElementById('grandTotal');
const printBtn = document.getElementById('printBtn');
const installBtn = document.getElementById('installBtn');

let items = [];
let deferredPrompt;

// Add item
addItemBtn.addEventListener('click', () => {
    const name = document.getElementById('itemName').value;
    const price = parseFloat(document.getElementById('itemPrice').value);
    const qty = parseInt(document.getElementById('itemQty').value);

    if (!name || isNaN(price) || isNaN(qty)) {
        alert('Please fill all fields correctly');
        return;
    }

    const total = price * qty;
    items.push({ name, price, qty, total });
    updateReceipt();
});

// Update receipt table
function updateReceipt() {
    receiptTableBody.innerHTML = '';
    let grandTotal = 0;
    items.forEach(item => {
        const row = `<tr>
            <td>${item.name}</td>
            <td>${item.qty}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>$${item.total.toFixed(2)}</td>
        </tr>`;
        receiptTableBody.innerHTML += row;
        grandTotal += item.total;
    });
    grandTotalEl.textContent = `Total: $${grandTotal.toFixed(2)}`;
}

// Print Receipt
printBtn.addEventListener('click', () => {
    window.print();
});

// Service Worker Registration
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js')
        .then(() => console.log('Service Worker Registered'));
}

// Install PWA
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.style.display = 'block';
});

installBtn.addEventListener('click', () => {
    installBtn.style.display = 'none';
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => deferredPrompt = null);
});
 
 

// Print only receipt
printBtn.addEventListener('click', () => {
    window.print();
});

// Save as PDF (uses same print dialog)
const savePdfBtn = document.getElementById('savePdfBtn');

savePdfBtn.addEventListener('click', () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Shop Info
    doc.setFontSize(14);
    doc.text("My Shop", 105, 10, null, null, "center");
    doc.setFontSize(10);
    doc.text("123 Main Street", 105, 17, null, null, "center");
    doc.text("Tel: 123-456-7890", 105, 23, null, null, "center");
    doc.setLineWidth(0.5);
    doc.line(10, 28, 200, 28); // horizontal line

    // Prepare table data
    const tableColumn = ["Item", "Qty", "Price", "Total"];
    const tableRows = [];

    items.forEach(item => {
        const rowData = [
            item.name,
            item.qty.toString(),
            "$" + item.price.toFixed(2),
            "$" + item.total.toFixed(2)
        ];
        tableRows.push(rowData);
    });

    // Add AutoTable
    doc.autoTable({
        startY: 30,
        head: [tableColumn],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [49, 126, 251] }, // Blue header
        styles: { fontSize: 10 }
    });

    // Grand Total
    let finalY = doc.lastAutoTable.finalY + 5;
    const grandTotal = items.reduce((sum, item) => sum + item.total, 0);
    doc.setFontSize(12);
    doc.text(`Grand Total: $${grandTotal.toFixed(2)}`, 105, finalY, null, null, "center");

    // Footer
    finalY += 10;
    doc.setFontSize(10);
    doc.text("Thank you for your purchase!", 105, finalY, null, null, "center");

    // Save PDF
    doc.save('receipt.pdf');
});
function saveReceipt() {
    if (!db) return;

    const transaction = db.transaction('receipts', 'readwrite');
    const store = transaction.objectStore('receipts');

    const receiptData = {
        date: new Date().toLocaleString(),
        items: [...items], // copy current items array
        total: items.reduce((sum, item) => sum + item.total, 0)
    };

    store.add(receiptData);

    transaction.oncomplete = () => console.log('Receipt saved to IndexedDB');
    transaction.onerror = (e) => console.error('Error saving receipt', e);
}
printBtn.addEventListener('click', () => {
    window.print();
    saveReceipt();
});

savePdfBtn.addEventListener('click', () => {
    // Generate PDF code here...
    saveReceipt();
});
function showReceipts() {
    const transaction = db.transaction('receipts', 'readonly');
    const store = transaction.objectStore('receipts');

    store.openCursor().onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
            console.log('Receipt ID:', cursor.key, cursor.value);
            cursor.continue();
        }
    };
}




