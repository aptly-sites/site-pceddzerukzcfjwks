// Aptly supplies some photos through its Cloudflare Image Resizing endpoint.
function rentalPhotoUrl(url,width){
 const prefix='https://workturbo.net/cdn-cgi/image//';
 if(!url.startsWith(prefix))return url;
 return url.replace(prefix,'https://workturbo.net/cdn-cgi/image/width='+width+',fit=scale-down,quality=80,format=auto/');
}
function setRentalPhoto(image,url,width,sizes){
 image.onerror=()=>{image.onerror=null;image.removeAttribute('srcset');image.src=url};
 if(sizes && rentalPhotoUrl(url,width)!==url){
   image.sizes=sizes;
   image.srcset=[480,800,1200,1800].map(w=>rentalPhotoUrl(url,w)+' '+w+'w').join(', ');
 }
 image.src=rentalPhotoUrl(url,width);
}
