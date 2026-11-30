import sys
# THROWAWAY SPIKE: stitch shared drawing helpers from kathputli.html with motion-part.js
s=open('kathputli.html').read()
a=s.index('<script>')+len('<script>'); b=s.index('function parshuram(')
bd0=s.index('// painted backdrop'); bd1=s.index('let out=`<defs>')
d0=bd1+len('let out='); d1=s.index('out+=`<rect width="${W}" height="${H}" fill="#1e0a08"/>`;')
defs=s[d0:d1].rstrip().rstrip(';').replace('</defs>`','${[2,3,4].map(b=>`<filter id="bl${b}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join("")}</defs>`')
html=s[:a].replace('Kathputli frame spike','Kathputli motion spike')+s[a:b]+s[bd0:bd1]+'const DEFS='+defs+';\n'+open(sys.argv[1] if len(sys.argv)>1 else 'motion-part.js').read()+'\n</script>\n</body></html>\n'
open(sys.argv[2] if len(sys.argv)>2 else 'kathputli-motion.html','w').write(html)
