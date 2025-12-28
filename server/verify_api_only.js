async function seedAndVerify() {
    try {
        console.log("Triggering Seeding via /api/seed-categories...");
        const seedRes = await fetch('http://127.0.0.1:5000/api/seed-categories', { method: 'POST' });
        const seedData = await seedRes.json();
        console.log("Seed Result:", seedData);

        console.log("Verifying GET /api/categories...");
        const response = await fetch('http://127.0.0.1:5000/api/categories');
        
        console.log("Status:", response.status);
        const data = await response.json();
        console.log("Data Length:", data.length);
        console.log("Sample Data:", data.slice(0, 3));
    } catch (error) {
        console.error("Error:", error.message);
    }
}

seedAndVerify();
