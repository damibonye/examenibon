const fs = require('fs');
const path = require('path');
const express = require('express');
const pc = require('picocolors');

const app = express();
const port = 4567;

const RUTA_COMPRAS = path.join(__dirname, 'BBDD', 'compras.json');
const RUTA_JUEGOS = path.join(__dirname, 'BBDD', 'juegos.json');

const juegos = require(RUTA_JUEGOS);
const compras = require(RUTA_COMPRAS);


app.use(express.json());

app.use((req, res, next) =>{
    res.on('finish', () => {
        const status = res.statusCode

        const statusColor = status < 400 ? pc.green(status) : pc.red(status);
        const method = pc.bold(pc.magenta(req.method));
        const url = pc.white(req.url);

        console.log(`[${method}] ${url} -> Estado: ${statusColor}`);
    });
    next();
});

//ENDPOINT JUEGIS

app.get('/api/juegos', (req, res) =>{
    res.json(juegos)
});

app.get('/api/juegos/:id', (req, res) =>{
    const id = Number(req.params.id);
    const juego = juegos.find(i => i.id === id);

    if (!juego) {
        return res.status(404).json({'error': 'El juego no existe'});

    }

    res.json(juego);

});

app.post('/api/juegos', (req, res) =>{

    const nuevoJuego = {
        id: Math.max(0, ...juegos.map(o => o.id)) + 1,
        titulo: req.body.titulo,
        desarrollador: req.body.desarrollador,
        anio: req.body.anio,
        genero: req.body.genero,
        precio: req.body.precio,
        retirado: false,
        copiasVendidas: 0,
    }

    juegos.push(nuevoJuego);

    fs.writeFileSync(RUTA_JUEGOS, JSON.stringify(juegos, null, 2));

    res.status(201).json(nuevoJuego);
})

app.put('/api/juegos/:id',(req, res) => {
    const id = Number(req.params.id);
    const index = juegos.findIndex(p => p.id === id);

    if (index === -1) {
        return res.status(404).json({'error': 'El juego no existe'});
    }

    juegos[index] = {
        id: juegos[index].id,
        titulo: req.body.titulo || juegos[index].titulo,
        desarrollador: req.body.desarrollador || juegos[index].desarrollador,
        anio: req.body.anio || juegos[index].anio,
        genero: req.body.genero || juegos[index].genero,
        precio: req.body.precio || juegos[index].precio,
        retirado: juegos[index].retirado,             
        copiasVendidas: juegos[index].copiasVendidas 
    };

    fs.writeFileSync(RUTA_JUEGOS, JSON.stringify(juegos, null ,2));

    res.json(juegos[index]);

});

app.delete('/api/juegos/:id', (req, res) =>{
 
    const id = Number(req.params.id);
    const index = juegos.findIndex(p => p.id === id);

    if (index === -1) {
        return res.status(404).json({'error': 'El juego no existe'});
    }
    const compraActiva = compras.find(c => c.juegoId === id && c.estado === 'Activa');
    if (compraActiva) {
        return res.status(409).json({ error: 'El juego tiene una compra en estado Activa'})
    }

    juegos.splice(index, 1)

    fs.writeFileSync(RUTA_JUEGOS, JSON.stringify(juegos, null ,2));

    res.json({'Eliminado': 'correctamente'});
});

app.delete('/api/juegos/titulo/:titulo', (req, res) =>{
    const titulo = req.params.titulo
    const index = juegos.findIndex(l => l.titulo === titulo);

    if (index === -1){
        return res.status(404).json({'error': 'titulo no existe'})
    }

    const deleted = juegos.find(k => k.titulo === titulo && k.estado === 'Activo');
        if (deleted){
        return res.status(409).json('El juego esta activo')
        }
    
    
    juegos.splice(index, 1)

    fs.writeFileSync(RUTA_JUEGOS, JSON.stringify(juegos, null, 2));

    res.json({'Juego': 'Eliminado'});

});
//ENDPOINT

app.get('/api/compras', (req, res)=>{
    res.json(compras)
});

app.get('/api/compras/:titulo', (req, res) =>{
    const titulo = req.params.titulo;
    const compra = compras.find(i => i.titulo === titulo);

    if (!compra) {
        return res.status(404).json({'error': 'No existe ese titulo'})
    }
    res.json(compra);
})

app.post('/api/compras', (req, res) =>{
    const juegoId = Number(req.body.juegoId);
    const usuario = req.body.usuario;
    const juego = juegos.find(j => j.id === juegoId);

    if (!juego) {
        return res.status(404).json({ error: 'El juego no existe' });
    }

    if (juego.retirado === true){
        return res.status(409).json({'retirado': 'es true'})
    }

    const compraActiva = compras.find(c => c.juegoId === juegoId && c.usuario === usuario && c.estado === 'Activa');
    if (compraActiva) {
    return res.status(409).json({ error: 'El usuario ya tiene una compra Activa de este juego' });
    }

    const numeros = compras.map(i => Number(i.codigo.slice(1)));
    const siguiente = Math.max(0, ...numeros) + 1;
    
    const nuevaCompra = {
        codigo: 'C' + String(siguiente).padStart(3, '0'),
        juegoId: juegoId,
        usuario: req.body.usuario,
        fecha: req.body.fecha,
        estado: 'Activa'
    }

    compras.push(nuevaCompra)
    
    fs.writeFileSync(RUTA_COMPRAS, JSON.stringify(compras, null, 2));

    res.status(201).json(nuevaCompra);

});

app.put('/api/compras/:codigo/reembolsar', (req, res) =>{
    const codigo = req.params.codigo
    const index = compras.findIndex(l => l.codigo === codigo);

    if (index === -1){
        return res.status(404).json({error: 'compra no existe'})
    }

    if (compras.estado === 'Reembolsada'){
        return res.status(409).json('Esta reembolsado')
    }

    compras[index] = {
        codigo: codigo,
        juegoId: req.body.juegoId || compras[index].juegoId,
        usuario: req.body.usuario || compras[index].usuario,
        fecha: req.body.fecha || compras[index].fecha,
        estado: req.body.estado || compras[index].estado
    }   
    fs.writeFileSync(RUTA_COMPRAS, JSON.stringify(compras, null, 2));

    res.json(compras[index]);

})

app.use((req, res) => {
    res.status(404).send('<h1> Error </h1><p> pagina no encontrada </p>')
});

app.listen(port, () =>{
    console.log(pc.green(`Consola escuchando en http://localhost:${port}`))
});