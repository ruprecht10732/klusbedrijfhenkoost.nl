const express = require('express');
const exphbs = require('express-handlebars');

const app = express();
const PORT = process.env.PORT || 3000;

const handlebars = exphbs.create({
    defaultLayout: 'main',
    layoutsDir: 'views/layouts'
});

app.engine('handlebars', handlebars.engine);
app.set('view engine', 'handlebars');
app.set('views', './views');

app.use(express.static('public'));

app.use((req, res, next) => {
    res.locals.year = new Date().getFullYear();
    next();
});

app.get('/', (req, res) => {
    res.render('index');
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
