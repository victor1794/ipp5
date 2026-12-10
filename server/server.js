
const express = require("express");
const cors = require("cors");
const path = require("path");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();

const PORT = process.env.PORT || 8080;
const MONGO_URL = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = "test";
const COLLECTION_NAME = "contacts";

app.use(cors());
app.use(express.json());

let contacts;

// Convert MongoDB document to API response
function formatContact(contact) {
    if (!contact) return null;

    const { _id, ...data } = contact;

    return {
        _uid: _id.toString(),
        ...data
    };
}

// Validate contact ID
function isValidId(id) {
    return ObjectId.isValid(id);
}

// GET - Get all contacts
app.get("/v1/contact", async (req, res) => {
    try {
        const result = await contacts.find({}).toArray();
        res.json(result.map(formatContact));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST - Create contact
app.post("/v1/contact", async (req, res) => {
    try {
        const { username, email, telephone } = req.body;

        if (!username || !email) {
            return res.status(400).json({
                error: "Username and email are required"
            });
        }

        const contact = {
            username,
            email,
            telephone: {
                mobile: telephone?.mobile || "",
                home: telephone?.home || ""
            }
        };

        const result = await contacts.insertOne(contact);
        const created = await contacts.findOne({
            _id: result.insertedId
        });

        res.status(201).json(formatContact(created));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Delete all contacts
app.delete("/v1/contact", async (req, res) => {
    try {
        const result = await contacts.deleteMany({});
        res.json({ deletedCount: result.deletedCount });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET - Get contact by ID
app.get("/v1/contact/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        if (!isValidId(uid)) {
            return res.status(400).json({ error: "Invalid contact ID" });
        }

        const contact = await contacts.findOne({
            _id: new ObjectId(uid)
        });

        if (!contact) {
            return res.status(404).json({ error: "Contact not found" });
        }

        res.json(formatContact(contact));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT - Update contact
app.put("/v1/contact/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        if (!isValidId(uid)) {
            return res.status(400).json({ error: "Invalid contact ID" });
        }

        const { username, email, telephone } = req.body;

        const result = await contacts.updateOne(
            { _id: new ObjectId(uid) },
            {
                $set: {
                    username,
                    email,
                    telephone: {
                        mobile: telephone?.mobile || "",
                        home: telephone?.home || ""
                    }
                }
            }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ error: "Contact not found" });
        }

        const updated = await contacts.findOne({
            _id: new ObjectId(uid)
        });

        res.json(formatContact(updated));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Delete contact by ID
app.delete("/v1/contact/:uid", async (req, res) => {
    try {
        const { uid } = req.params;

        if (!isValidId(uid)) {
            return res.status(400).json({ error: "Invalid contact ID" });
        }

        const result = await contacts.deleteOne({
            _id: new ObjectId(uid)
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: "Contact not found" });
        }

        res.json({ message: "Contact deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const publicDir = path.join(__dirname, "..", "client", "dist", "client", "browser");

app.use(express.static(publicDir));

app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/v1/")) {
        return res.sendFile(path.join(publicDir, "index.html"));
    }
    next();
});
// Connect to MongoDB and start server
async function startServer() {
    const client = new MongoClient(MONGO_URL);

    await client.connect();

    console.log("MongoDB connected");

    const db = client.db(DB_NAME);
    contacts = db.collection(COLLECTION_NAME);

    app.listen(PORT, () => {
        console.log(`Server started on port ${PORT}`);
    });
}

startServer().catch(error => {
    console.error("Server startup error:", error);
    process.exit(1);
});


