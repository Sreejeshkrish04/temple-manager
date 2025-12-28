const API_URL = 'http://127.0.0.1:5000/api';

const seed = async () => {
    try {
        const testTx = {
            date: '2024-05-20',
            type: 'income',
            amount: 5000,
            category: 'Festivals',
            remarks: 'API Seed'
        };
        
        console.log('Seeding transaction via API...');
        const res = await fetch(`${API_URL}/transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testTx)
        });
        
        if (res.ok) {
            const data = await res.json();
            console.log('Seeded successfully:', data._id);
        } else {
            console.error('Seed failed:', res.status, res.statusText);
        }
    } catch (err) {
        console.error('Seed error:', err);
    }
};

seed();
