// scripts/verify_dept_crud.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Company from "../models/Company.js";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

async function log(msg) {
    console.log(`[${new Date().toLocaleTimeString()}] ${msg}`);
}

async function verify() {
    await mongoose.connect(MONGODB_URI);
    log("Connected to MongoDB");

    try {
        // 1. Find a Manager
        const manager = await User.findOne({ role: "manager" }).populate("company_id");
        if (!manager) throw new Error("No manager found");
        log(`Using Manager: ${manager.name} (${manager.company_id.name})`);

        // 2. Create Department (Simulate POST)
        const deptName = "CRUD Test Dept " + Date.now();
        const newDept = await Department.create({
            name: deptName,
            companyId: manager.company_id._id,
            createdBy: manager._id,
            status: "active"
        });
        log(`Created Department: ${newDept.name} (ID: ${newDept._id})`);

        // 3. Read Department (Simulate GET /:id)
        // We need to test the POPULATE logic which was failing
        const fetchedDept = await Department.findById(newDept._id)
            .populate("companyId", "name")
            .populate("managerId", "name")
            .lean();

        if (!fetchedDept.companyId) throw new Error("Failed to populate companyId");
        log(`Fetched Department: ${fetchedDept.name} (Company: ${fetchedDept.companyId.name})`);

        // 4. Update Department (Simulate PUT)
        // This was failing due to missing Company import in [id]/route.js
        // We can't simulate the route handler exactly without running the server,
        // but we can verify the model logic works if we were to run the code in the route.
        // However, the error "MissingSchemaError" happens when Mongoose tries to populate
        // a model that hasn't been registered.
        // Since we imported Company at the top of THIS script, it works here.
        // The real test is hitting the API.

        // Let's use fetch to hit the running server
        const API_URL = "http://localhost:3002/api";
        const token = "dev-manager-bypass-2024"; // Using the dev bypass token we saw earlier

        // A. CREATE via API
        log("Testing API Create...");
        const createRes = await fetch(`${API_URL}/departments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                name: "API Test Dept " + Date.now(),
                description: "Created via API script"
            })
        });

        if (!createRes.ok) {
            const err = await createRes.json();
            throw new Error(`API Create Failed: ${JSON.stringify(err)}`);
        }
        const apiDept = await createRes.json();
        log(`API Created Dept: ${apiDept.name} (${apiDept._id})`);

        // B. UPDATE via API
        log("Testing API Update...");
        const updateRes = await fetch(`${API_URL}/departments/${apiDept._id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                description: "Updated via API script"
            })
        });

        if (!updateRes.ok) {
            const err = await updateRes.json();
            throw new Error(`API Update Failed: ${JSON.stringify(err)}`);
        }
        const updatedApiDept = await updateRes.json();
        log(`API Updated Dept: ${updatedApiDept.description}`);

        // C. DELETE via API
        log("Testing API Delete...");
        const deleteRes = await fetch(`${API_URL}/departments/${apiDept._id}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!deleteRes.ok) {
            const err = await deleteRes.json();
            throw new Error(`API Delete Failed: ${JSON.stringify(err)}`);
        }
        log("API Delete Success");

        // Cleanup manual dept
        await Department.findByIdAndDelete(newDept._id);
        log("Cleanup complete");

        log("✅ Verification SUCCESS: Full CRUD cycle working");

    } catch (error) {
        console.error("❌ Verification FAILED:", error);
    } finally {
        await mongoose.disconnect();
    }
}

verify();
