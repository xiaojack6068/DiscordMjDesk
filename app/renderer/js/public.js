// 弹窗函数
function popUp(level, content) {
  console.log(level)

  let icon = -1;
  if (level === 'info' || level === 'succeed') { icon = 1 }
  else if (level == 'error') { icon = 2 }

  layer.open({
    title: '消息',
    content: content,
    icon: icon,
    end: function () {
      if (level === 'succeed') {
        const auth = $('#authorization').val();
        localStorage.setItem('auth', auth);
        window.api.send("jump");
      }
    }
  });
}

// 监听主进程发送的message事件
window.api.receive("message", (data) => {
  console.log(data.level, data.content);
  popUp(data.level, data.content)
});
