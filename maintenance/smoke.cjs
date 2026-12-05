process.env.NODE_ENV = 'production';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {createRequire} = require('node:module');
const front = createRequire(path.resolve('frontend/package.json'));
const back = createRequire(path.resolve('backend/package.json'));
const React=front('react');
const {renderToString}=front('react-dom/server');
const {MemoryRouter}=front('react-router-dom');
const babel=front('@babel/core');
const filename=path.resolve('frontend/src/routes/Content.jsx');
const code=babel.transformSync(fs.readFileSync(filename,'utf8'),{filename,babelrc:false,configFile:false,presets:[front.resolve('@babel/preset-react')],plugins:[front.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
const mod={exports:{}};
new Function('require','module','exports',code)((id)=>{
 if(id.startsWith('../pages/')) {const name=id.split('/').pop();return {__esModule:true,default:()=>React.createElement('p',null,name)};}
 if(id.includes('categoryIds'))return {__esModule:true,default:['sample']};
 return front(id);
},mod,mod.exports);
for(const [url,expected] of [['/login','Login'],['/register','Register'],['/password-reset','PasswordReset'],['/profile','Profile'],['/profile/edit','ProfileEdit'],['/subscription','Subscription'],['/main/sample','Category'],['/main/sample/fotos','PhotosGallery'],['/main/sample/videos','VideosGallery'],['/main/sample/fotos/example','PhotoDetailed'],['/main/sample/videos/example','VideoDetailed']]){
 const html=renderToString(React.createElement(MemoryRouter,{initialEntries:[url]},React.createElement(mod.exports.default)));
 assert.ok(html.includes('>'+expected+'<'),url);
}
console.log('PASS: 11 actual Content routes, page components replaced with local markers');
// External services are replaced before loading the actual Express app.
for(const name of ['userService','paymentService']){const id=path.resolve('backend/src/services/'+name+'.js');require.cache[id]={id,filename:id,loaded:true,exports:{}};}
const app=back('./src/app');
const express=back('express');
const multer=back('multer');
const uploadApp=express();uploadApp.post('/upload',multer({storage:multer.memoryStorage()}).single('file'),(req,res)=>res.json({name:req.file.originalname,bytes:req.file.size}));
(async()=>{
 const server=app.listen(0,'127.0.0.1');const upload=uploadApp.listen(0,'127.0.0.1');
 await Promise.all([server,upload].map(s=>new Promise(resolve=>s.on('listening',resolve))));
 const {Server}=back('socket.io');const io=new Server(server);
 try{
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(base+'/coffee')).status,418);
 assert.equal((await fetch(base+'/missing')).status,404);
 const preflight=await fetch(base+'/coffee',{method:'OPTIONS',headers:{Origin:'http://localhost:3000','Access-Control-Request-Method':'GET'}});assert.equal(preflight.status,204);
 const handshake=await fetch(base+'/socket.io/?EIO=4&transport=polling');assert.equal(handshake.status,200);assert.ok((await handshake.text()).startsWith('0'));
 const data=new FormData();data.append('file',new Blob(['sample']),'sample.txt');
 const response=await fetch('http://127.0.0.1:'+upload.address().port+'/upload',{method:'POST',body:data});assert.deepEqual(await response.json(),{name:'sample.txt',bytes:6});
 console.log('PASS: actual app /coffee, 404, CORS; normal Socket.IO handshake and in-memory Multer upload');
 }finally{io.close();server.close();upload.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
