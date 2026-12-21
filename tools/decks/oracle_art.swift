import AppKit
// Render original scans without cropping or stretching; titles are modern card furniture.
struct Spec: Decodable { let key: String; let width: Int; let height: Int; let ink: String; let paper: String; let motif: Int; let names: [String]; let files: [String] }
let spec = try JSONDecoder().decode([Spec].self,from:Data(contentsOf:URL(fileURLWithPath:CommandLine.arguments[1])))
let out=URL(fileURLWithPath:CommandLine.arguments[2])
func color(_ hex:String)->NSColor {
 let n=UInt32(hex,radix:16)!
 return NSColor(srgbRed:CGFloat((n>>16)&255)/255,green:CGFloat((n>>8)&255)/255,blue:CGFloat(n&255)/255,alpha:1)
}
for s in spec {
 let w=CGFloat(s.width),h=CGFloat(s.height),ink=color(s.ink),paper=color(s.paper)
 let dir=out.appendingPathComponent(s.key);try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
 func render(_ name:String,_ draw:(CGContext)->Void)throws {
  let c=CGContext(data:nil,width:s.width,height:s.height,bitsPerComponent:8,bytesPerRow:s.width*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.interpolationQuality = .high
  draw(c)
  try NSBitmapImageRep(cgImage:c.makeImage()!).representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent(name+".png"))
 }
 for i in s.names.indices {
  let im=NSBitmapImageRep(data:try Data(contentsOf:URL(fileURLWithPath:s.files[i])))!.cgImage!
  try render(String(format:"%02d",i+1)) { c in
   c.setFillColor(paper.cgColor);c.fill(CGRect(x:0,y:0,width:w,height:h))
   let margin:CGFloat=24, bottom:CGFloat=90, top:CGFloat=24
   let scale=min((w-margin*2)/CGFloat(im.width),(h-bottom-top)/CGFloat(im.height))
   let iw=CGFloat(im.width)*scale,ih=CGFloat(im.height)*scale
   c.draw(im,in:CGRect(x:(w-iw)/2,y:bottom+(h-bottom-top-ih)/2,width:iw,height:ih))
   c.setStrokeColor(ink.withAlphaComponent(0.4).cgColor);c.setLineWidth(1.5)
   c.stroke(CGRect(x:12,y:12,width:w-24,height:h-24))
   NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(cgContext:c,flipped:false)
   let style=NSMutableParagraphStyle();style.alignment = .center;style.lineBreakMode = .byWordWrapping
   var fontSize:CGFloat=29
   var attrs:[NSAttributedString.Key:Any]=[:]
   let title=s.names[i] as NSString
   repeat {
    attrs=[.font:NSFont(name:"Georgia",size:fontSize) ?? NSFont.systemFont(ofSize:fontSize),.foregroundColor:ink,.paragraphStyle:style]
    if title.size(withAttributes:attrs).width < w-48 {break};fontSize-=1
   } while fontSize>17
   let box=title.boundingRect(with:CGSize(width:w-48,height:64),options:[.usesLineFragmentOrigin,.usesFontLeading],attributes:attrs)
   title.draw(with:CGRect(x:24,y:14+(64-box.height)/2,width:w-48,height:64),options:[.usesLineFragmentOrigin,.usesFontLeading],attributes:attrs)
   NSGraphicsContext.restoreGraphicsState()
  }
 }
 try render("back") { c in
  c.setFillColor(ink.cgColor);c.fill(CGRect(x:0,y:0,width:w,height:h))
  c.setStrokeColor(paper.cgColor)
  for d in [CGFloat(16),24,36] {c.setLineWidth(d==24 ? 3:1.4);c.stroke(CGRect(x:d,y:d,width:w-2*d,height:h-2*d))}
  let x=w/2,y=h/2,r=w*0.34
  func rosette(_ cx:CGFloat,_ cy:CGFloat,_ radius:CGFloat,_ petals:Int) {
   c.setLineWidth(1.7)
   for j in 0..<petals {
    let a=CGFloat(j)*2*CGFloat.pi/CGFloat(petals)
    let rr=radius*0.53
    let dx=radius*0.43*cos(a),dy=radius*0.43*sin(a)
    c.strokeEllipse(in:CGRect(x:cx+dx-rr,y:cy+dy-rr,width:rr*2,height:rr*2))
   }
  }
  for scale in [CGFloat(1.0),0.94,0.76,0.72] {c.setLineWidth(1.5);let d=r*scale;c.strokeEllipse(in:CGRect(x:x-d,y:y-d,width:d*2,height:d*2))}
  rosette(x,y,r*0.77,s.motif)
  for i in 0..<24 {
   let a=CGFloat(i)*CGFloat.pi/12
   c.setFillColor(paper.cgColor)
   let a0=CGPoint(x:x+cos(a)*r*0.84,y:y+sin(a)*r*0.84)
   c.fillEllipse(in:CGRect(x:a0.x-3,y:a0.y-3,width:6,height:6))
  }
  for cy in [h*0.13,h*0.87] {rosette(x,cy,w*0.083,6)}
  for cy in [h*0.23,h*0.77] {
   for cx in [w*0.17,w*0.83] {rosette(cx,cy,w*0.05,4)}
  }
 }
}
