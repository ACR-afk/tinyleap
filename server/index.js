const express = require('express')
const cors = require('cors')
const path = require('path')

const app = express()

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

app.use('/api/auth', require('./routes/auth'))
app.use('/api/invites', require('./routes/invites'))
app.use('/api/enrollment', require('./routes/enrollment'))
app.use('/api/children', require('./routes/children'))
app.use('/api/attendance', require('./routes/attendance'))
app.use('/api/notes', require('./routes/notes'))
app.use('/api/photos', require('./routes/photos'))
app.use('/api/messages', require('./routes/messages'))
app.use('/api/milestones', require('./routes/milestones'))
app.use('/api/calendar', require('./routes/calendar'))
app.use('/api/users', require('./routes/users'))
app.use('/api/checkins', require('./routes/checkins'))
app.use('/api/meals', require('./routes/meals'))
app.use('/api/meal-logs', require('./routes/meal-logs'))
app.use('/api/activities', require('./routes/activities'))
app.use('/api/food-alerts', require('./routes/food-alerts'))
app.use('/api/payments', require('./routes/payments'))

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

const PORT = 3001
app.listen(PORT, () => console.log(`TinyLeap server running on http://localhost:${PORT}`))
