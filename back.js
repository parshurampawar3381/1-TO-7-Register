if (!document.querySelector(".back-btn")) {
  const b = document.createElement("button");
  b.className = "outline"; b.textContent = "← मागे";
  b.style.cssText = "width:auto;margin:8px 16px;padding:8px 16px";
  b.onclick = () => history.length > 1 ? history.back() : location.replace("index.html");
  document.body.prepend(b);
}
