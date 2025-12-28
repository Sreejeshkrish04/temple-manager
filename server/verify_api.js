async function testBackend() {
    try {
        console.log("Testing Monthly View...");
        const monthRes = await fetch('http://localhost:5000/api/summary?month=2025-12');
        const monthData = await monthRes.json();
        console.log("Month Response:", monthData);

        console.log("\nTesting Yearly View...");
        const yearRes = await fetch('http://localhost:5000/api/summary?year=2025');
        const yearData = await yearRes.json();
        console.log("Year Response:", yearData);

        console.log("\nTesting Transactions Yearly Filter...");
        const transRes = await fetch('http://localhost:5000/api/transactions?year=2025');
        const transData = await transRes.json();
        console.log("Transactions (Year 2025):", transData.length, "items found");


    } catch (error) {
        console.error("Error:", error);
    }
}

testBackend();
