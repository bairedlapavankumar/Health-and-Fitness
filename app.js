const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');

const port = process.env.PORT || 3000;
const app = express();

// Middleware to parse URL-encoded data and JSON payloads
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json()); // This is needed to parse JSON bodies
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

// MongoDB Connection
const connectDB = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/fitness-application";
        await mongoose.connect(mongoUri);
        console.log("Database connected 🖇️ ✅");
    } catch (error) {
        console.error("Database connection failed ⚠️😖", error);
        process.exit(1);
    }
};
connectDB();

// User Schema
const userSchema = new mongoose.Schema({
    email: { type: String, unique: true, required: true },
    username: { type: String, unique: true, required: true },
    name: String,
    password: String,
    role: { type: String, enum: ['user', 'trainer'], required: true },
    isPremium: { type: Boolean, default: false },
    premiumSince: { type: Date, default: null }
});
const User = mongoose.model('User', userSchema);

// Payment Schema
const paymentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    customerName: { type: String, default: 'Guest' },
    customerEmail: { type: String, default: '' },
    plan: { type: String, default: 'Diet Planning & Trainers Monitoring' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String, enum: ['card', 'upi'], required: true },
    cardLast4: { type: String, default: null },
    upiId: { type: String, default: null },
    transactionId: { type: String, unique: true, required: true },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
    createdAt: { type: Date, default: Date.now }
});
const Payment = mongoose.model('Payment', paymentSchema);

// Appointment Schema
const appointmentSchema = new mongoose.Schema({
    name: String,
    email: String,
    trainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gender: String,
    age: Number,
    date: Date,
    time: String,
    appointmentType: String,
    appointmentPhone: Number
});
const Appointments = mongoose.model('Appointments', appointmentSchema);

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'landing.html'));
});

// Signup Route
app.post('/signup', async (req, res) => {
    try {
        const { name, username, password, email, role } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'Email already registered! Try another.' });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ email, username, name, password: hashedPassword, role });
        await newUser.save();
        res.redirect('/login.html');
    } catch (err) {
        res.status(500).json({ error: `Error occurred: ${err.message}` });
    }
});

// Login Route
app.post('/login', async (req, res) => {
    try {
        console.log("Received login request:", req.body); // Debugging log

        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) {
            console.log("User not found!");
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            console.log("Incorrect password!");
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        console.log(`Login successful for: ${username}`);
        res.json({
            role: user.role,
            userId: user._id,
            userName: user.name || user.username,
            userEmail: user.email,
            isPremium: Boolean(user.isPremium),
            redirect: user.role === 'user' ? '/user_dashboard.html' : '/trainer_dashboard.html',
            trainerId: user.role === 'trainer' ? user._id : null
        });
    } catch (err) {
        console.error("Error in login:", err);
        res.status(500).json({ error: `Error occurred: ${err.message}` });
    }
});
// Logout Route
app.post('/logout', (req, res) => {
    // Remove the trainerId from localStorage on the client-side (this will be handled in JavaScript)
    res.json({ success: true, message: 'Logged out successfully' });
});

app.post('/userappointment', async (req, res) => {
    try {
        const { name, email, trainerId, gender, age, date, time, appointmentType, appointmentPhone } = req.body;
        console.log("Trainer ID received:", trainerId); // Should now show a valid trainer ID

        // Validate the trainer ID format
        if (!mongoose.Types.ObjectId.isValid(trainerId)) {
            console.log("Invalid ObjectId format");
            return res.status(400).json({ error: 'Invalid trainer ID. Please select a valid trainer.' });
        }

        // Check if the trainer exists and if they are a trainer
        const trainer = await User.findById(trainerId);
        console.log("Trainer found:", trainer);

        if (!trainer || trainer.role !== 'trainer') {
            console.log("Trainer not found or not a trainer");
            return res.status(400).json({ error: 'Trainer not found. Please select a valid trainer.' });
        }

        // Create the appointment
        const newAppointment = new Appointments({
            name, email, trainerId, gender, age, date, time, appointmentType, appointmentPhone
        });
        await newAppointment.save();
        res.redirect('/asucces.html');
    } catch (err) {
        console.error("Error in /userappointment:", err);
        res.status(500).json({ error: `Error occurred: ${err.message}` });
    }
});
// Route for trainer to fetch details of a user (client) based on user ID
// Fetch appointments for a specific trainer
app.get('/trainer/appointments/:trainerId', async (req, res) => {
    try {
        const { trainerId } = req.params;

        // Validate trainerId format
        if (!mongoose.Types.ObjectId.isValid(trainerId)) {
            return res.status(400).json({ error: 'Invalid Trainer ID format' });
        }

        // Check if trainer exists and is actually a trainer
        const trainer = await User.findOne({ _id: trainerId, role: 'trainer' });
        if (!trainer) {
            return res.status(404).json({ error: 'Trainer not found' });
        }

        // Fetch appointments for this trainer
        const appointments = await Appointments.find({ trainerId }).populate('trainerId', 'name');

        res.json(appointments);
    } catch (err) {
        console.error("Error fetching trainer's appointments:", err);
        res.status(500).json({ error: `Error fetching appointments: ${err.message}` });
    }
});

// Fetch All Appointments Route
app.get('/api/appointments', async (req, res) => {
    try {
        const appointments = await Appointments.find();
        res.json(appointments);
    } catch (err) {
        res.status(500).json({ error: `Error fetching appointments: ${err.message}` });
    }
});

// Route to serve User Dashboard
app.get("/user_dashboard", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "user_dashboard.html"));
});

// Route to serve Trainer Dashboard
app.get("/trainer_dashboard", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "trainer_dashboard.html"));
});


// Fetch All Trainers Route
app.get('/api/trainers', async (req, res) => {
    try {
        const trainers = await User.find({ role: 'trainer' }).select('_id name');
        res.json(trainers);
    } catch (err) {
        res.status(500).json({ error: `Error fetching trainers: ${err.message}` });
    }
});

function validateCardDetails({ cardNumber, expirationDate, cvv }) {
    const cleanCard = String(cardNumber || '').replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(cleanCard)) {
        return { valid: false, error: 'Enter a valid 13 to 19 digit card number.' };
    }
    const expMatch = String(expirationDate || '').trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!expMatch) {
        return { valid: false, error: 'Enter a valid expiration date in MM/YY format.' };
    }
    const expMonth = Number(expMatch[1]);
    const expYear = 2000 + Number(expMatch[2]);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
        return { valid: false, error: 'Card expiration date is in the past.' };
    }
    const cleanCvv = String(cvv || '').trim();
    if (!/^\d{3,4}$/.test(cleanCvv)) {
        return { valid: false, error: 'Enter a valid 3 or 4 digit CVV.' };
    }
    return { valid: true, cardLast4: cleanCard.slice(-4) };
}

function validateUpiDetails({ upiId }) {
    const cleanUpi = String(upiId || '').trim();
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(cleanUpi)) {
        return { valid: false, error: 'Enter a valid UPI ID (e.g., yourname@okbank).' };
    }
    return { valid: true, upiId: cleanUpi };
}

// Process Premium Payment Route
app.post('/api/payments', async (req, res) => {
    try {
        const {
            userId,
            customerName,
            customerEmail,
            paymentMethod,
            cardNumber,
            expirationDate,
            cvv,
            upiId
        } = req.body;

        if (!['card', 'upi'].includes(paymentMethod)) {
            return res.status(400).json({ error: 'Please select a valid payment method (card or upi).' });
        }

        const validation = paymentMethod === 'card'
            ? validateCardDetails({ cardNumber, expirationDate, cvv })
            : validateUpiDetails({ upiId });

        if (!validation.valid) {
            return res.status(400).json({ error: validation.error });
        }

        let matchedUser = null;
        if (userId && mongoose.Types.ObjectId.isValid(userId)) {
            matchedUser = await User.findById(userId);
        } else if (customerEmail && String(customerEmail).trim()) {
            matchedUser = await User.findOne({ email: String(customerEmail).trim() });
        }

        const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const payment = new Payment({
            userId: matchedUser ? matchedUser._id : null,
            customerName: String(customerName || (matchedUser && matchedUser.name) || 'Guest').trim(),
            customerEmail: String(customerEmail || (matchedUser && matchedUser.email) || '').trim(),
            plan: 'Diet Planning & Trainers Monitoring',
            amount: 99,
            currency: 'INR',
            paymentMethod,
            cardLast4: validation.cardLast4 || null,
            upiId: validation.upiId || null,
            transactionId,
            status: 'completed'
        });
        await payment.save();

        if (matchedUser) {
            matchedUser.isPremium = true;
            matchedUser.premiumSince = new Date();
            await matchedUser.save();
        }

        res.status(201).json({
            success: true,
            message: 'Payment completed successfully!',
            isPremium: true,
            payment: {
                transactionId: payment.transactionId,
                amount: payment.amount,
                currency: payment.currency,
                plan: payment.plan,
                paymentMethod: payment.paymentMethod,
                cardLast4: payment.cardLast4,
                upiId: payment.upiId,
                customerName: payment.customerName,
                customerEmail: payment.customerEmail,
                status: payment.status,
                createdAt: payment.createdAt
            }
        });
    } catch (err) {
        console.error('Error processing payment:', err);
        res.status(500).json({ error: `Payment failed: ${err.message}` });
    }
});

// Fetch Payment Receipt by Transaction ID
app.get('/api/payments/:transactionId', async (req, res) => {
    try {
        const payment = await Payment.findOne({ transactionId: req.params.transactionId });
        if (!payment) {
            return res.status(404).json({ error: 'Transaction not found.' });
        }
        res.json(payment);
    } catch (err) {
        res.status(500).json({ error: `Error fetching payment: ${err.message}` });
    }
});

// Start Server
app.listen(port, () => {
    console.log(`Server running at ${port}`);
});
