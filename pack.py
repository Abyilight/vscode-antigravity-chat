import zipfile, pathlib, json, html
base=pathlib.Path(__file__).resolve().parent
src=base/'bridge'
meta=json.loads((src/'package.json').read_text(encoding='utf-8-sig'))
pkg=base/f"{meta['name']}-{meta['version']}.vsix"
with zipfile.ZipFile(pkg,'w',zipfile.ZIP_DEFLATED) as z:
 z.writestr('[Content_Types].xml','''<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="json" ContentType="application/json"/><Default Extension="vsixmanifest" ContentType="text/xml"/><Default Extension="md" ContentType="text/markdown"/><Default Extension="js" ContentType="application/javascript"/></Types>''')
 z.writestr('extension.vsixmanifest',f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
<Metadata><Identity Language="en-US" Id="{meta['name']}" Version="{meta['version']}" Publisher="{meta['publisher']}"/>
<DisplayName>{html.escape(meta['displayName'])}</DisplayName>
<Description xml:space="preserve">{html.escape(meta['description'])}</Description>
<Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="{meta['engines']['vscode']}"/><Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui"/></Properties></Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/>
<Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/><Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/></Assets></PackageManifest>''')
 for name in ['package.json','README.md','extension.js','acp.js','controls.js','dashboard.js','models.json','agents.js','host.js','conversations.js']:z.write(src/name,'extension/'+name)
 vendor=src/'vendor'/'ws'
 for file in sorted([vendor/'index.js',vendor/'package.json',*list((vendor/'lib').glob('*.js'))]):
  z.write(file,'extension/'+file.relative_to(src).as_posix())
 z.write(vendor/'LICENSE','extension/vendor/ws/LICENSE.md')
with zipfile.ZipFile(pkg) as z:assert z.testzip() is None
print(pkg)
