const {app,BrowserWindow,shell}=require('electron');
const {start,server}=require('./server');
let window;
app.whenReady().then(async()=>{try{await start()}catch(e){if(e.code!=='EADDRINUSE')throw e}window=new BrowserWindow({width:1450,height:900,minWidth:950,minHeight:680,backgroundColor:'#07111d',title:'WBGC Broadcast Premium',webPreferences:{nodeIntegration:false,contextIsolation:true}});await window.loadURL('http://127.0.0.1:4177/');window.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('http://127.0.0.1:4177/'))return {action:'allow'};shell.openExternal(url);return {action:'deny'}})});
app.on('window-all-closed',()=>{server.close();app.quit()});
