import AppKit
let sz=NSSize(width:360,height:674)
let img=NSImage(size:sz)
img.lockFocus()
func color(_ r:CGFloat,_ g:CGFloat,_ b:CGFloat)->NSColor{NSColor(red:r,green:g,blue:b,alpha:1)}
color(0.89,0.81,0.62).setFill(); NSRect(origin:.zero,size:sz).fill()
color(0.18,0.30,0.25).setFill(); NSRect(x:13,y:13,width:334,height:648).fill()
color(0.78,0.56,0.31).setStroke()
for k in [22.0,29.0] {let b=NSBezierPath(rect:NSRect(x:k,y:k,width:360-2*k,height:674-2*k));b.lineWidth=2;b.stroke()}
for y in stride(from:49,through:625,by:32) {for x in stride(from:48,through:312,by:33) {
let p=NSBezierPath();p.move(to:NSPoint(x:x,y:y+7));p.line(to:NSPoint(x:x+5,y:y));p.line(to:NSPoint(x:x,y:y-7));p.line(to:NSPoint(x:x-5,y:y));p.close();p.lineWidth=1.1;p.stroke()
}}
let center=NSPoint(x:180,y:337)
color(0.18,0.30,0.25).setFill();NSBezierPath(ovalIn:NSRect(x:111,y:268,width:138,height:138)).fill()
for r in [64.0,58.0,30.0] {let p=NSBezierPath(ovalIn:NSRect(x:180-r,y:337-r,width:2*r,height:2*r));p.lineWidth=2;p.stroke()}
for i in 0..<12 {let a=Double(i)*Double.pi/6;let p=NSBezierPath();p.move(to:center);p.line(to:NSPoint(x:180+55*cos(a),y:337+55*sin(a)));p.lineWidth=1.6;p.stroke()}
color(0.78,0.56,0.31).setFill();NSBezierPath(ovalIn:NSRect(x:171,y:328,width:18,height:18)).fill()
img.unlockFocus()
try NSBitmapImageRep(data:img.tiffRepresentation!)!.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:CommandLine.arguments[1]))
