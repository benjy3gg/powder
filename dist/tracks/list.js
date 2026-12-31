// The courses of the game, in the order of the menu. To add one: put its folder here and its name in this list. How a course is written: README.md
// Older versions of the game read this list too. The course lanes needs v155
const old=(()=>{try{const v=+localStorage.getItem('powder-ver')||0;return v>0&&v<155}catch{return false}})();
export default ['snow','snowpark','dirt-trails','bike-park','cypress','test-strip',...(old?[]:['lanes']),'own'];
