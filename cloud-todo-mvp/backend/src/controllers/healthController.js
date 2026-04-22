function healthController() {
  return {
    async getHealth() {
      return {
        status: 'ok',
        timestamp: new Date().toISOString()
      };
    }
  };
}

module.exports = { healthController };
