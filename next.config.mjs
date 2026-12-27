export default {poweredByHeader:false,async rewrites(){return [{source:'/api/:path*',destination:(process.env.HANZI_API||'http://127.0.0.1:8000')+'/api/:path*'}]}}
