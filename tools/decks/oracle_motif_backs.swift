import AppKit
// Original, reversible artwork. Normalized coordinates keep each motif proportional to the deck.
let dest = URL(fileURLWithPath: CommandLine.arguments[1])
try FileManager.default.createDirectory(at: dest, withIntermediateDirectories:true)
func color(_ s:String)->CGColor {
 let n=UInt32(s,radix:16)!
 return NSColor(srgbRed:CGFloat((n>>16)&255)/255,green:CGFloat((n>>8)&255)/255,blue:CGFloat(n&255)/255,alpha:1).cgColor
}
let designs:[(String,Int,String,String,String)] = [
 ("gods",570,"e6d6b6","4f392b","9e694b"),
 ("egypt",730,"193f4a","e0bd6d","a94b34"),
 ("moon",700,"223950","d7d1b4","a9bdc5"),
 ("fables",720,"772e36","e8d4ad","a99e69"),
 ("forest",820,"293e32","d6c5a4","8b9b72")
]
for (key,width,bg,fg,accent) in designs {
 let w=CGFloat(width),h:CGFloat=1000
 let c=CGContext(data:nil,width:width,height:1000,bitsPerComponent:8,bytesPerRow:width*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!
 c.setFillColor(color(bg));c.fill(CGRect(x:0,y:0,width:w,height:h))
 c.translateBy(x:w/2,y:h/2)
 c.scaleBy(x:w/100,y:h/160)
 c.setLineCap(.round);c.setLineJoin(.round)
 func line(_ pts:[CGPoint],_ weight:CGFloat=0.32,_ ink:String?=nil) {
   c.setStrokeColor(color(ink ?? fg));c.setLineWidth(weight);c.beginPath()
   c.addLines(between:pts);c.strokePath()
 }
 func p(_ x:CGFloat,_ y:CGFloat)->CGPoint{CGPoint(x:x,y:y)}
 func curve(_ a:CGPoint,_ b:CGPoint,_ m:CGPoint,_ n:CGPoint,_ wt:CGFloat=0.32,_ ink:String?=nil) {
   c.setStrokeColor(color(ink ?? fg));c.setLineWidth(wt);c.beginPath()
   c.move(to:a);c.addCurve(to:b,control1:m,control2:n);c.strokePath()
 }
 func oval(_ x:CGFloat,_ y:CGFloat,_ a:CGFloat,_ b:CGFloat,_ fill:String?=nil,_ wt:CGFloat=0.32) {
   let r=CGRect(x:x-a,y:y-b,width:a*2,height:b*2)
   if let fill=fill { c.setFillColor(color(fill));c.fillEllipse(in:r) }
   c.setStrokeColor(color(fg));c.setLineWidth(wt);c.strokeEllipse(in:r)
 }
 func rect(_ x:CGFloat,_ y:CGFloat,_ a:CGFloat,_ b:CGFloat,_ fill:String?=nil,_ wt:CGFloat=0.3) {
   let r=CGRect(x:x,y:y,width:a,height:b)
   if let fill=fill {c.setFillColor(color(fill));c.fill(r)}
   c.setStrokeColor(color(fg));c.setLineWidth(wt);c.stroke(r)
 }
 func leaf(_ x:CGFloat,_ y:CGFloat,_ angle:CGFloat,_ length:CGFloat,_ breadth:CGFloat,_ ink:String?=nil) {
   c.saveGState();c.translateBy(x:x,y:y);c.rotate(by:angle)
   c.setFillColor(color(ink ?? accent));c.setStrokeColor(color(fg));c.setLineWidth(0.25)
   c.beginPath();c.move(to:p(0,0));c.addQuadCurve(to:p(0,length),control:p(-breadth,length*0.5));c.addQuadCurve(to:p(0,0),control:p(breadth,length*0.5));c.closePath();c.drawPath(using:.fillStroke)
   line([p(0,0),p(0,length)],0.19)
   c.restoreGState()
 }
 func twice(_ body:()->Void) {for i in 0..<2 { c.saveGState();c.rotate(by:CGFloat(i)*CGFloat.pi);body();c.restoreGState() }}
 func diamond(_ x:CGFloat,_ y:CGFloat,_ r:CGFloat){line([p(x,y+r),p(x+r,y),p(x,y-r),p(x-r,y),p(x,y+r)],0.4)}
 // All motifs either centered or repeated with 180° rotation; orientation never gives a reversal away.
 rect(-47,-77,94,154,nil,0.5);rect(-43.8,-73.7,87.6,147.4,nil,0.26)
 switch key {
 case "gods":
   // The recurring architectural niche, shell vault and classical foliate ornament.
   twice {
     for x in [-32.0,32.0] as [CGFloat] {
       rect(x-2,-1,4,42,nil,0.4)
       for k in [-1.0,0,1] {line([p(x+CGFloat(k),1),p(x+CGFloat(k),39)],0.23)}
       rect(x-4,41,8,3,accent)
       for j in 0..<6 {leaf(x,CGFloat(6+j*5),x<0 ? -0.75:0.75,8,2)}
     }
     c.setStrokeColor(color(fg));c.setLineWidth(0.5);c.beginPath();c.addArc(center:p(0,37),radius:32,startAngle:0,endAngle:.pi,clockwise:false);c.strokePath()
     for i in 0...12 {let a=CGFloat(i)*CGFloat.pi/12;line([p(0,37),p(28*cos(a),37+28*sin(a))],0.25)}
     oval(0,43,4,4,accent); diamond(0,71,2.4)
   }
   oval(0,0,15,15,nil,0.65);oval(0,0,11.5,11.5,nil,0.33)
   for i in 0..<10 {let a=CGFloat(i)*CGFloat.pi/5;leaf(6*cos(a),6*sin(a),a - .pi/2,4.5,1.7)}
 case "egypt":
   // Solar disks and the gridded painted shrine bases in the plates, with paired wing-like feather bands.
   twice {
     oval(0,33,11,11,accent,0.65);oval(0,33,7.5,7.5,nil)
     for side in [-1.0,1.0] as [CGFloat] {
       for i in 0..<11 {
         let x=CGFloat(9+i*2),y=CGFloat(27-i)
         curve(p(side*7,33),p(side*x,y),p(side*14,37-CGFloat(i)*0.3),p(side*x,36-CGFloat(i)),0.55,i%3==0 ? accent:fg)
       }
       for i in 0..<5 {rect(side*CGFloat(6+i*7)-2,58,4,8,i%2==0 ? accent:nil)}
     }
     rect(-36,56,72,12,nil,0.5)
     diamond(0,48,4)
   }
   for i in 0..<12 {let a=CGFloat(i)*CGFloat.pi/6;line([p(9*cos(a),9*sin(a)),p(14*cos(a),14*sin(a))],0.55)}
   oval(0,0,9,9,accent,0.6);oval(0,0,4,4,nil)
 case "moon":
   // Moon discs, sweeping clouds, waters and concentric wave lines from ukiyo-e landscapes.
   twice {
     oval(0,34,16,16,fg,0.45)
     c.saveGState();c.setFillColor(color(bg));c.fillEllipse(in:CGRect(x:-7,y:21,width:26,height:30));c.restoreGState()
     for j in 0..<5 {
       let y=CGFloat(8+j*4)
       curve(p(-39,y),p(39,y+6),p(-11,y+17),p(6,y-12),0.47,j%2==0 ? accent:fg)
       curve(p(-39,y+1.4),p(39,y+7.4),p(-11,y+18.4),p(6,y-10.6),0.2,accent)
     }
     for row in 0..<3 { for i in 0..<4 {
       let x=CGFloat(-30+i*20)+(row%2==0 ? 0:10),y=CGFloat(55+row*6)
       if x>36 {continue}
       for rad in [3.0,5.0,7.0] as [CGFloat] {
         c.setStrokeColor(color(accent));c.setLineWidth(0.28);c.beginPath();c.addArc(center:p(x,y),radius:rad,startAngle:0,endAngle:.pi,clockwise:false);c.strokePath()
       }
     }}
   }
   oval(0,0,4.8,4.8,fg);oval(0,0,8,8,nil,0.26)
 case "fables":
   // The leafy forest and field setting that repeatedly frames Winter's animal fables.
   twice {
     for side in [-1.0,1.0] as [CGFloat] {
       curve(p(0,4),p(side*32,65),p(side*18,13),p(side*37,44),0.7)
       for j in 0..<6 {
         let y=CGFloat(17+j*7),x=side*CGFloat(14+j*3)
         leaf(x,y,side*0.72,10,4)
         leaf(x,y+3,-side*0.8,12,4,fg)
       }
       oval(side*29,56,2.8,3.7,accent)
     }
     // A small bird among the leaves (echoes the recurring avian fables).
     c.setFillColor(color(fg));c.beginPath()
     c.move(to:p(-13,31));c.addQuadCurve(to:p(9,35),control:p(-1,26));c.addQuadCurve(to:p(16,43),control:p(8,45));c.addLine(to:p(22,42));c.addLine(to:p(16,40));c.addQuadCurve(to:p(-6,35),control:p(12,30));c.closePath();c.fillPath()
     line([p(-3,32),p(-7,27),p(-10,27)],0.4)
     oval(13,42,0.8,0.8,bg)
   }
   diamond(0,0,10); oval(0,0,4.6,4.6,accent)
 case "forest":
   // Bauer's dark spruce forests, roots and small crowns found in the fairy-tale scenes.
   twice {
     for x in [-29.0,0,29] as [CGFloat] {
       let y:CGFloat = x==0 ? 70:61
       line([p(x,4),p(x,y)],0.85)
       for j in 0..<8 {
         let top=y-CGFloat(j*7),r=CGFloat(2+j)*1.4
         line([p(x-r,top-5),p(x,top),p(x+r,top-5)],0.8,j%2==0 ? fg:accent)
         line([p(x-r*0.75,top-7),p(x,top-3),p(x+r*0.75,top-7)],0.3)
       }
       for side in [-1.0,1] as [CGFloat] {curve(p(x,4),p(x+side*12,-1),p(x+side*3,2),p(x+side*10,4),0.45)}
     }
     // Small crown framed by fine branching foliage.
     line([p(-8,38),p(-10,49),p(-4,44),p(0,50),p(4,44),p(10,49),p(8,38),p(-8,38)],0.6)
     for i in [-10.0,0,10] {oval(CGFloat(i),i==0 ? 50:49,1.2,1.2,accent)}
   }
   oval(0,0,8,8,accent,0.5);diamond(0,0,4)
 default: break
 }
 let data=NSBitmapImageRep(cgImage:c.makeImage()!).representation(using:.png,properties:[:])!
 try data.write(to:dest.appendingPathComponent(key+".png"))
}
