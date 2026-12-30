import { parse, NodeTypes } from '@vue/compiler-dom'

// Bind UI text to the site's reactive language without duplicating application
// templates. Leave input values, user quotes, notes and event logic untouched.
export function localize() {
  return {
    name: 'sprout-demo-language',
    enforce: 'pre',
    transform(source, id) {
      if (!id.includes('/app/pages/') || !id.endsWith('.vue') || id.endsWith('/Buddy.vue')) return
      const start = source.indexOf('<template>') + 10
      const template = source.slice(start, source.lastIndexOf('</template>'))
      const edits = []
      function replace(loc, value) {
        edits.push([start + loc.start.offset, start + loc.end.offset, value])
      }
      function visit(node) {
        if (node.type === NodeTypes.TEXT && /[一-龥]/.test(node.content)) {
          replace(node.loc, '{{ $tr(' + JSON.stringify(node.content) + ') }}')
        } else if (node.type === NodeTypes.INTERPOLATION) {
          const expr = node.content.loc.source
          if (expr.trim() === 'title') replace(node.loc, '{{ family.nickname || $tr(title) }}')
          else if (expr.includes('names(f,')) replace(node.loc, '{{ f.nickname || $tr((' + expr + ')) }}')
          else if (!['text', 'note', 'e.note', 'n.note', 'code', 'invite'].includes(expr.trim()))
            replace(node.loc, '{{ $tr((' + expr + ')) }}')
        } else if (node.type === NodeTypes.ELEMENT) {
          if (node.tag === 'svg') return
          for (const p of node.props) {
            const attr = p.type === NodeTypes.ATTRIBUTE ? p.name : p.name === 'bind' ? p.arg?.content : null
            if (!['aria-label', 'placeholder', 'title', 'alt'].includes(attr)) continue
            if (p.value && /[一-龥]/.test(p.value.content))
              replace(p.loc, ':' + attr + '="$tr(\'' + p.value.content + '\')"')
            if (p.exp) replace(p.exp.loc, '$tr((' + p.exp.loc.source + '))')
          }
        }
        node.children?.forEach(visit)
      }
      visit(parse(template, { expressionPlugins: ['typescript'] }))
      for (const [a, b, value] of edits.reverse()) source = source.slice(0, a) + value + source.slice(b)
      return source
    },
  }
}
