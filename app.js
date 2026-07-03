const http = require('http');
const fs = require('fs');
const express = require('express');
const mysql = require('mysql2'); // driver para conectar a MySQL

const server = express();

server.use(express.urlencoded({ extended: true })); // necesario para poder leer req.body de los formularios
server.use(express.static('public')); // sirve css, imágenes y html de la carpeta public

// === CONEXIÓN A LA BD === (cambiar "database" según el proyecto)
const conexion = mysql.createConnection({
    host:'localhost',
    user:'root',
    password:'1414',
    database:'tienda_videojuegos'
});

const cabecera = fs.readFileSync('public/header.html','utf8');
const final = fs.readFileSync('public/footer.html','utf8');

// ----------------- LOGIN -----------------
// usuario/clave fijos en el código, solo para practicar el flujo (no valida contra la BD)
server.post("/login",(req,res)=>{

    const usuario = req.body.usuario;
    const clave = req.body.clave;

    if((usuario=="admin")&&(clave=="12345"))
    {
        const contenido = `
            <center>
            <h1>Bienvenido administrador</h1>
            <br>
            <a href="/productos">VER CATALOGO DE PRODUCTOS</a> 
            </center>
            `;
            res.send(cabecera+contenido+final);
    }
    else{
            const contenido = `
            <center>
            <h1>USUARIO Y/O CLAVE INCORRECTA</h1>
            <br>
            <a href="/">Volver a intentar</a>
            </center>
            `;
            res.send(cabecera+contenido+final);
    }

});

// ----------------- CRUD PRODUCTOS -----------------
// (cambiar "productos" por el nombre de tu tabla en todas las rutas y queries)

// READ - listar todo
server.get("/productos",(req,res)=>{

    conexion.query("select * from productos",(error,data)=>{
        let fila = ``;
        if(error)
        {
            fila = `
            <tr>
            <td colspan="6">NO HAY REGISTROS DE PRODUCTOS</td>
            </tr>
            `;

        }
        else{
            // recorre cada fila de la BD y arma el HTML de la tabla
            for(const i of data){
                fila += `
                    <tr>
                        <td>${i.id}</td><td>${i.nombre}</td><td>${i.categoria}</td><td>$${i.precio}</td><td>${i.stock}</td><td><a href="/editar_producto?id=${i.id}">Editar</a>&nbsp; <a href="/eliminar_producto?id=${i.id}">Eliminar</a></td>
                    </tr>
                `;
            }
        }
// Armamos la tabla completa con las filas generadas arriba
        const contenido = `
            <center>
                <h1>CATALOGO DE PRODUCTOS</h1>
                <table border="1" width="700">
                    <tr>
                        <td>
                                <table width="100%">
                                    <tr>
                                        <td>ID</td><td>NOMBRE</td><td>CATEGORIA</td><td>PRECIO</td><td>STOCK</td><td>ACCION</td>
                                    </tr>
                                    ${fila}
                                </table>
                        </td>
                    </tr>
                </table>
                        <br><input type="button" name="btn_nuevo" value="NUEVO PRODUCTO" onClick="location='/nuevo_producto';">
            </center>
        `;
        res.send(cabecera+contenido+final);

    });

});

// CREATE - mostrar formulario vacío
server.get("/nuevo_producto",(req,res)=>{

    const contenido = `
        <center>
        <form name="insertar" action="/insertar_producto"  method="POST">
        <table border="1" width="600">
            <tr>
                <td>
                    <h1>NUEVO PRODUCTO</h1>
                    <table>
                        <tr>
                            <td>NOMBRE</td><td><input type="text" name="nombre" value="" requiered></td>
                        </tr>
                        <tr>
                            <td>CATEGORIA</td><td><input type="text" name="categoria" value="" requiered></td>
                        </tr>
                        <tr>
                            <td>PRECIO</td><td><input type="number" step="0.01" name="precio" value="" requiered></td>
                        </tr>
                        <tr>
                            <td>STOCK</td><td><input type="number" name="stock" value="" requiered></td>
                        </tr>
                        <tr>
                            <td colspan="2" align="center"><input type="submit" name="btn_insertar" value="Crear Producto" requiered></td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
        </form>
        </center>
        `;
        res.send(cabecera+contenido+final);

});

// CREATE - guardar en la BD (los ? evitan inyección SQL, siempre parametrizado)
server.post("/insertar_producto", (req, res) => {
    const { nombre, categoria, precio, stock } = req.body;

    
    if (!nombre || nombre.length < 3 || nombre.length > 50) {
        return res.send("<script>alert('Nombre inválido: mínimo 3 y máximo 50 caracteres');location='/productos';</script>");
    }
    if (!categoria || categoria.length < 3 || categoria.length > 30) {
        return res.send("<script>alert('Categoría inválida: mínimo 3 y máximo 30 caracteres');location='/productos';</script>");
    }
    if (!/^\d+(\.\d{1,2})?$/.test(precio)) {
        return res.send("<script>alert('Precio inválido: debe ser numérico con hasta 2 decimales');location='/productos';</script>");
    }
    if (!/^\d+$/.test(stock) || stock < 0) {
        return res.send("<script>alert('Stock inválido: debe ser número entero positivo');location='/productos';</script>");
    }

    // Inserción
    conexion.query(
        "INSERT INTO productos(nombre,categoria,precio,stock) VALUES(?,?,?,?)",
        [nombre, categoria, precio, stock],
        (err) => {
            if (err) {
                const contenido = `
                <center>
                <h1>ERROR AL INSERTAR</h1>
                <br><br>
                <input type="button" name="btn" value="Regresar al Catalogo" onClick="location='/productos';">
                </center>`;
                res.send(cabecera + contenido + final);
            } else {
                const contenido = `
                <script>
                    alert("Producto agregado correctamente");
                    location="/productos";
                </script>`;
                res.send(cabecera + contenido + final);
            }
        }
    );
});


// UPDATE - mostrar formulario con datos actuales (id llega por req.query, no por req.body)
server.get("/editar_producto",(req,res)=>{

        const id_recibo= req.query.id;

        conexion.query("select * from productos where id=?",[id_recibo],(err,data)=>{

            if(err||data.length==0){
                    const contenido = `
                    <center>
                    <h1>NO EXISTE ESE PRODUCTO</h1>
                    <br><br>
                    <input type="button" name="btn" value="Regresar al Catalogo" onClick="location='/productos';">
                    </center>
                    `;
                    res.send(cabecera+contenido+final);
            }
            else{

                    const nombre_recibo = data[0].nombre;
                    const categoria_recibo = data[0].categoria;
                    const precio_recibo = data[0].precio;
                    const stock_recibo = data[0].stock;
                    const contenido = `
                        <center>
                        <form name="editarp" action="/actualizar_producto"  method="POST">
                        <input type="hidden" name="id" value="${id_recibo}">
                        <table border="1" width="600">
                            <tr>
                                <td>
                                    <table>
                                        <tr>
                                            <td>NOMBRE</td><td><input type="text" name="nombre" value="${nombre_recibo}" readonly></td>
                                        </tr>
                                        <tr>
                                            <td>CATEGORIA</td><td><input type="text" name="categoria" value="${categoria_recibo}" readonly></td>
                                        </tr>
                                        <tr>
                                            <td>PRECIO</td><td><input type="number" step="0.01" name="precio" value="${precio_recibo}"></td>
                                        </tr>
                                        <tr>
                                            <td>STOCK</td><td><input type="number" name="stock" value="${stock_recibo}"></td>
                                        </tr>
                                        <tr>
                                            <td colspan="2" align="center"><input type="submit" name="btn_actualizar" value="Actualizar Producto"></td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                        </table>
                        </form>
                        </center>
                        `;
                        res.send(cabecera+contenido+final);
            }

        });

});

// UPDATE - guardar cambios (aquí solo actualizamos precio y stock; ajusta según lo que necesites editar)
server.post("/actualizar_producto",(req,res)=>{

        const id_recibo= req.body.id;
        const precio_recibido = req.body.precio;
        const stock_recibido = req.body.stock;

        conexion.query("update productos set precio=?, stock=? where id=?",[precio_recibido,stock_recibido,id_recibo],(err,data)=>{
            if(err){
                    const contenido = `
                    <center>
                    <h1>ERROR AL ACTUALIZAR</h1>
                    <br><br>
                    <input type="button" name="btn" value="Regresar al Catalogo" onClick="location='/productos';">
                    </center>
                    `;
                    res.send(cabecera+contenido+final);
            }
            else{
                   const contenido = `
                   <script>
                        alert("Producto actualizado");
                        location="/productos";
                   </script>
                    `;
                    res.send(cabecera+contenido+final);
            }

        });

});

// DELETE - paso 1: pedir confirmación
server.get("/eliminar_producto",(req,res)=>{

        const id_recibo= req.query.id;
        conexion.query("select * from productos where id=?",[id_recibo],(err,data)=>{

            if(err||data.length==0){
                    const contenido = `
                    <center>
                    <h1>NO EXISTE ESE PRODUCTO</h1>
                    <br><br>
                    <input type="button" name="btn" value="Regresar al Catalogo" onClick="location='/productos';">
                    </center>
                    `;
                    res.send(cabecera+contenido+final);
            }
            else{
                    const nombre_producto=data[0].nombre;
                    const contenido = `
                    <center>
                    <h1>¿Esta seguro(a) que desea eliminar el producto <b>${nombre_producto}</b>?</h1>
                    <br>
                    <input type="button" name="btn1" value="SI" onClick="location='/confirmar_eliminacion_producto?id=${id_recibo}';">
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                    <input type="button" name="btn1" value="NO" onClick="location='/productos';">
                    </center>
                    `;
                    res.send(cabecera+contenido+final);
            }
        });

});

// DELETE - paso 2: eliminar de verdad
server.get("/confirmar_eliminacion_producto",(req,res)=>{

        const id_recibo= req.query.id;

        conexion.query("delete from productos where id=?",[id_recibo],(err,data)=>{
            if(err){
                    const contenido = `
                    <center>
                    <h1>ERROR AL ELIMINAR</h1>
                    <br><br>
                    <input type="button" name="btn" value="Regresar al Catalogo" onClick="location='/productos';">
                    </center>
                    `;
                    res.send(cabecera+contenido+final);
            }
            else{
                   const contenido = `
                   <script>
                        alert("Producto eliminado");
                        location="/productos";
                   </script>
                    `;
                    res.send(cabecera+contenido+final);
            }

        });

});

server.listen(3000, () => {
    console.log('Servidor iniciado en puerto 3000 (OK) ');
});


