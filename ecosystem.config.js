module.exports = {
    apps: [
        {
            name: 'monitor-service',
            script: 'dist/main.js',
            cwd: '/home/scaique/Documentos/Projetos/monitor-service',
            instances: 1,
            autorestart: true,
            watch: false,
            max_memory_restart: '1G',
            env_file: '.env',
            env: {
                NODE_ENV: 'production',
            },
        },
    ],
};
