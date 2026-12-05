process.env.NODE_ENV = 'production';
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const fs = require('node:fs');
const {createRequire} = require('node:module');
const front = createRequire(path.resolve(__dirname, '../package.json'));

const React=front('react');
const {renderToString}=front('react-dom/server');
const {MemoryRouter}=front('react-router-dom');
const babel=front('@babel/core');
const filename=path.resolve(__dirname, '../src/routes/Content.jsx');
const code=babel.transformSync(fs.readFileSync(filename,'utf8'),{filename,babelrc:false,configFile:false,presets:[front.resolve('@babel/preset-react')],plugins:[front.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
const mod={exports:{}};
new Function('require','module','exports',code)((id)=>{
 if(id.startsWith('../pages/')) {const name=id.split('/').pop();return {__esModule:true,default:()=>React.createElement('p',null,name)};}
 if(id.includes('categoryIds'))return {__esModule:true,default:['sample']};
 return front(id);
},mod,mod.exports);
for(const [url,expected] of [['/login','Login'],['/register','Register'],['/password-reset','PasswordReset'],['/profile','Profile'],['/profile/edit','ProfileEdit'],['/subscription','Subscription'],['/main/sample','Category'],['/main/sample/fotos','PhotosGallery'],['/main/sample/videos','VideosGallery'],['/main/sample/fotos/example','PhotoDetailed'],['/main/sample/videos/example','VideoDetailed']]){
 test('route '+url, () => {
 const html=renderToString(React.createElement(MemoryRouter,{initialEntries:[url]},React.createElement(mod.exports.default)));
 assert.ok(html.includes('>'+expected+'<'),url);
 });
}
