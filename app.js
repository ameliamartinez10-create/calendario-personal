// Calendario personal — app.js
(function(){
  const DAYS_CONTAINER = document.getElementById('days')
  const MONTH_YEAR = document.getElementById('monthYear')
  const PREV = document.getElementById('prev')
  const NEXT = document.getElementById('next')
  const TODAY_BTN = document.getElementById('today')

  const MODAL = document.getElementById('modal')
  const CLOSE_MODAL = document.getElementById('closeModal')
  const EVENT_FORM = document.getElementById('eventForm')
  const EVENT_ID = document.getElementById('eventId')
  const EVENT_DATE = document.getElementById('eventDate')
  const EVENT_TIME = document.getElementById('eventTime')
  const EVENT_TITLE = document.getElementById('eventTitle')
  const EVENT_COLOR = document.getElementById('eventColor')
  const EVENT_DURATION = document.getElementById('eventDuration')
  const DELETE_BTN = document.getElementById('deleteBtn')

  let viewDate = new Date()

  // Events are stored as array in localStorage
  function loadEvents(){
    try{
      const raw = localStorage.getItem('calendar.events')
      return raw? JSON.parse(raw): []
    }catch(e){return []}
  }
  function saveEvents(evts){
    localStorage.setItem('calendar.events', JSON.stringify(evts))
  }

  function uid(){return Date.now().toString(36) + Math.random().toString(36).slice(2,7)}

  function startOfMonth(d){return new Date(d.getFullYear(), d.getMonth(), 1)}
  function endOfMonth(d){return new Date(d.getFullYear(), d.getMonth()+1, 0)}

  // helper to convert #rrggbb or rgb(...) to {r,g,b}
  function hexToRgb(hex){
    if(!hex) throw new Error('no color')
    hex = hex.trim()
    if(hex.startsWith('rgb')){
      const nums = hex.match(/\d+/g).map(Number)
      return {r:nums[0], g:nums[1], b:nums[2]}
    }
    const h = hex.replace('#','')
    const bigint = parseInt(h,16)
    return {r:(bigint>>16)&255, g:(bigint>>8)&255, b:bigint&255}
  }

  function render(){
    DAYS_CONTAINER.innerHTML = ''
    const year = viewDate.getFullYear(), month = viewDate.getMonth()
    const start = startOfMonth(viewDate)
    const end = endOfMonth(viewDate)
    MONTH_YEAR.textContent = viewDate.toLocaleString('es-ES',{month:'long', year:'numeric'})

    // first day index (Mon=1..Sun=7 transform to 0..6 with Mon=0)
    const firstWeekday = (start.getDay() + 6) % 7
    const daysBefore = firstWeekday
    const totalCells = daysBefore + end.getDate()
    const rows = Math.ceil(totalCells / 7)
    const cells = rows * 7

    const events = loadEvents()

    for(let i=0;i<cells;i++){
      const el = document.createElement('div')
      el.className = 'day'

      const dayIndex = i - daysBefore + 1
      if(dayIndex < 1 || dayIndex > end.getDate()){
        el.classList.add('other')
        // compute date for dataset
        const date = new Date(year, month, dayIndex)
        el.dataset.date = date.toISOString().slice(0,10)
        el.innerHTML = `<div class="date">${Math.abs(dayIndex)}</div>`
      } else {
        const date = new Date(year, month, dayIndex)
        const iso = date.toISOString().slice(0,10)
        el.dataset.date = iso
        el.innerHTML = `<div class="date">${dayIndex}</div><div class="add">+</div><div class="events"></div>`

        // mark today
        const today = new Date()
        if(iso === today.toISOString().slice(0,10)){
          el.style.boxShadow = 'inset 0 0 0 2px rgba(124,77,255,0.12)'
        }

        // populate events
        const dayEvents = events.filter(e=>e.date===iso).sort((a,b)=> (a.time||'') > (b.time||'')?1:-1)
        const evContainer = el.querySelector('.events')
        dayEvents.forEach(ev=>{
          const evEl = document.createElement('div')
          evEl.className = 'event'
          evEl.style.background = ev.color || 'var(--accent1)'
          evEl.title = ev.title
          evEl.dataset.id = ev.id
          // compute display time and end time if duration provided
          let time = ''
          if(ev.time){
            time = `<span class="time">${ev.time}`
            if(ev.duration && ev.duration>0){
              // calculate end time
              const start = new Date(ev.date + 'T' + ev.time)
              const end = new Date(start.getTime() + ev.duration*60000)
              const hh = String(end.getHours()).padStart(2,'0')
              const mm = String(end.getMinutes()).padStart(2,'0')
              time += ` - ${hh}:${mm}`
            }
            time += `</span>`
          }
          evEl.innerHTML = time + `<span class="title">${ev.title}</span>`
          // determine contrast for text (light or dark)
          try{
            const col = ev.color || getComputedStyle(document.documentElement).getPropertyValue('--accent1')
            const c = hexToRgb(col)
            const lum = (0.2126*c.r + 0.7152*c.g + 0.0722*c.b)/255
            evEl.dataset.contrast = lum > 0.6 ? 'light' : 'dark'
          }catch(e){ evEl.dataset.contrast='dark' }
          evEl.addEventListener('click', (e)=>{ e.stopPropagation(); openEditEvent(ev.id) })
          evContainer.appendChild(evEl)
        })
      }

      el.addEventListener('click', ()=> openAddForDate(el.dataset.date))
      DAYS_CONTAINER.appendChild(el)
    }
  }

  function openAddForDate(isoDate){
    EVENT_ID.value = ''
    EVENT_DATE.value = isoDate
    EVENT_TIME.value = ''
    EVENT_TITLE.value = ''
    EVENT_COLOR.value = '#ff8a65'
    DELETE_BTN.classList.add('hidden')
    showModal('Añadir evento')
  }

  function openEditEvent(id){
    const events = loadEvents()
    const ev = events.find(x=>x.id===id)
    if(!ev) return
    EVENT_ID.value = ev.id
    EVENT_DATE.value = ev.date
    EVENT_TIME.value = ev.time||''
  EVENT_DURATION.value = ev.duration || ''
    EVENT_TITLE.value = ev.title
    EVENT_COLOR.value = ev.color||'#ff8a65'
    DELETE_BTN.classList.remove('hidden')
    showModal('Editar evento')
  }

  function showModal(title){
    document.getElementById('modalTitle').textContent = title
    MODAL.classList.remove('hidden')
    MODAL.setAttribute('aria-hidden','false')
    EVENT_DATE.focus()
  }
  function closeModal(){
    MODAL.classList.add('hidden')
    MODAL.setAttribute('aria-hidden','true')
  }

  EVENT_FORM.addEventListener('submit', (e)=>{
    e.preventDefault()
    const id = EVENT_ID.value || uid()
    const evts = loadEvents()
    const payload = {
      id,
      date: EVENT_DATE.value,
      time: EVENT_TIME.value,
      duration: parseInt(EVENT_DURATION.value || '0', 10) || 0,
      title: EVENT_TITLE.value,
      color: EVENT_COLOR.value
    }
    const exists = evts.findIndex(x=>x.id===id)
    if(exists>=0) evts[exists]=payload; else evts.push(payload)
    saveEvents(evts)
    closeModal()
    render()
  })

  DELETE_BTN.addEventListener('click', ()=>{
    const id = EVENT_ID.value
    if(!id) return
    let evts = loadEvents()
    evts = evts.filter(x=>x.id!==id)
    saveEvents(evts)
    closeModal()
    render()
  })

  CLOSE_MODAL.addEventListener('click', closeModal)
  MODAL.addEventListener('click', (e)=>{ if(e.target===MODAL) closeModal() })

  PREV.addEventListener('click', ()=>{ viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth()-1, 1); render() })
  NEXT.addEventListener('click', ()=>{ viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth()+1, 1); render() })
  TODAY_BTN.addEventListener('click', ()=>{ viewDate = new Date(); render() })

  // initial render
  render()
})();
