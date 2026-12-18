const {app,BrowserWindow}=require('electron');
const {start}=require('./server');
let server;
app.whenReady().then(async()=>{server=await start(3939);const win=new BrowserWindow({width:1440,height:940,backgroundColor:'#08121d',webPreferences:{contextIsolation:true,nodeIntegration:false}});win.loadURL('http://127.0.0.1:3939');win.on('closed',()=>app.quit());});
app.on('before-quit',()=>{if(server)server.close();});
