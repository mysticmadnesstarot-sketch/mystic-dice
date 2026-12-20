import AppKit
// Usage: swift mantegna_art.swift <source-jpeg-dir> <output-png-dir>
let src = URL(fileURLWithPath: CommandLine.arguments[1])
let dir = URL(fileURLWithPath: CommandLine.arguments[2])
try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
let w = 720, h = 1000
func render(_ name: String, _ draw: (CGContext)->Void) throws {
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w*4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.interpolationQuality = .high
    draw(ctx)
    let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
    try rep.representation(using: .png, properties: [:])!.write(to: dir.appendingPathComponent(name+".png"))
}
for i in 1...50 {
    let n = String(format:"%02d",i)
    let data = try Data(contentsOf: src.appendingPathComponent(n+".jpg"))
    let rep = NSBitmapImageRep(data:data)!
    let image = rep.cgImage!
    try render(n) { c in
        let sample = (rep.colorAt(x: 4, y: 4) ?? NSColor(calibratedWhite: 0.88, alpha:1)).usingColorSpace(.deviceRGB)!
        c.setFillColor(sample.cgColor); c.fill(CGRect(x:0,y:0,width:w,height:h))
        let scale = min(CGFloat(w)/CGFloat(image.width),CGFloat(h)/CGFloat(image.height))
        let iw=CGFloat(image.width)*scale, ih=CGFloat(image.height)*scale
        c.draw(image,in:CGRect(x:(CGFloat(w)-iw)/2,y:(CGFloat(h)-ih)/2,width:iw,height:ih))
    }
}
try render("back") { c in
    let ink = CGColor(red: 0.20, green: 0.105, blue: 0.084, alpha:1)
    let red = CGColor(red: 0.30, green: 0.13, blue: 0.105, alpha:1)
    let paper = CGColor(red: 0.85, green: 0.74, blue: 0.55, alpha:1)
    c.setFillColor(paper); c.fill(CGRect(x:0,y:0,width:w,height:h))
    c.setFillColor(red); c.fill(CGRect(x:22,y:22,width:w-44,height:h-44))
    c.setStrokeColor(paper)
    for i in [CGFloat(36),44,58,64] {
        c.setLineWidth(i == 44 ? 4:1.5)
        c.stroke(CGRect(x:i,y:i,width:CGFloat(w)-2*i,height:CGFloat(h)-2*i))
    }
    func star(_ x:CGFloat,_ y:CGFloat,_ r:CGFloat,_ points:Int) {
        c.beginPath()
        for j in 0..<(points*2) {
            let a=CGFloat(j)*CGFloat.pi/CGFloat(points)+CGFloat.pi/2
            let rr=j%2==0 ? r:r*0.33
            let pt=CGPoint(x:x+cos(a)*rr,y:y+sin(a)*rr)
            if j==0 {c.move(to:pt)} else {c.addLine(to:pt)}
        }
        c.closePath();c.drawPath(using:.fillStroke)
    }
    c.setFillColor(paper);c.setLineWidth(1)
    for y in stride(from:CGFloat(94),through:906,by:58) {
        for x in stride(from:CGFloat(99),through:621,by:58) {
            if hypot(x-360,y-500)>270 && hypot(x-360,y-145)>52 && hypot(x-360,y-855)>52 { star(x,y,9,4) }
        }
    }
    c.setFillColor(ink);c.fillEllipse(in:CGRect(x:100,y:240,width:520,height:520))
    c.setStrokeColor(paper)
    for r in [CGFloat(252),246,232,220,191,185,148,142,96,90] {
        c.setLineWidth(r==232 ? 4:1.8)
        c.strokeEllipse(in:CGRect(x:360-r,y:500-r,width:2*r,height:2*r))
    }
    c.setFillColor(paper)
    for i in 0..<24 {
        let a = CGFloat(i)*CGFloat.pi/12
        star(360+210*cos(a),500+210*sin(a),i%2==0 ? 11:5,4)
    }
    c.setLineWidth(1.8)
    for i in 0..<32 {
        let a=CGFloat(i)*CGFloat.pi/16
        c.move(to:CGPoint(x:360+96*cos(a),y:500+96*sin(a)))
        c.addLine(to:CGPoint(x:360+142*cos(a),y:500+142*sin(a)));c.strokePath()
    }
    star(360,500,74,8)
    c.setFillColor(ink);c.fillEllipse(in:CGRect(x:347,y:487,width:26,height:26))
    c.setStrokeColor(paper);c.strokeEllipse(in:CGRect(x:347,y:487,width:26,height:26))
    c.setFillColor(paper)
    star(360,145,38,8);star(360,855,38,8)
}
