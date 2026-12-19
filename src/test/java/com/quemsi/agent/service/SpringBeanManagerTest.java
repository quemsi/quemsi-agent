package com.quemsi.agent.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.quartz.Scheduler;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.test.util.ReflectionTestUtils;

import com.quemsi.agent.config.AgentProperties;
import com.quemsi.commons.util.FileNameUtil;
import com.quemsi.model.api.ApiClient;
import com.quemsi.model.dto.AgentModel;
import com.quemsi.model.dto.DatasourceType;
import com.quemsi.model.dto.StorageType;
import com.quemsi.model.flow.AgentBeanNames;
import com.quemsi.model.flow.db.mysql.DataSourceFactoryMySql;
import com.quemsi.model.flow.out.AWSS3Drive;
import com.quemsi.model.flow.out.LStorage;
import com.quemsi.model.flow.out.LocalDrive;

class SpringBeanManagerTest {

    private static final String NAME = "backup";

    private GenericApplicationContext context;
    private DefaultListableBeanFactory beanFactory;
    private SpringBeanManager beanManager;

    @BeforeEach
    void setUp() {
        context = new GenericApplicationContext();
        beanFactory = context.getDefaultListableBeanFactory();
        beanFactory.registerSingleton("fileNameUtil", new FileNameUtil());
        beanFactory.registerSingleton("scheduler", mock(Scheduler.class));
        beanFactory.registerSingleton("agentBatchedLogger", mock(AgentBatchedLogger.class));
        context.refresh();

        AgentProperties agentProperties = new AgentProperties();
        agentProperties.setAgentId(1L);

        beanManager = new SpringBeanManager();
        ReflectionTestUtils.setField(beanManager, "beanFactory", beanFactory);
        ReflectionTestUtils.setField(beanManager, "context", context);
        ReflectionTestUtils.setField(beanManager, "apiClient", mock(ApiClient.class));
        ReflectionTestUtils.setField(beanManager, "scheduler", beanFactory.getBean(Scheduler.class));
        ReflectionTestUtils.setField(beanManager, "agentBatchedLogger", beanFactory.getBean(AgentBatchedLogger.class));
        ReflectionTestUtils.setField(beanManager, "agentProperties", agentProperties);
    }

    @AfterEach
    void tearDown() {
        context.close();
    }

    @Test
    void sameLogicalNameRegistersDistinctBeans() {
        AgentModel.Timer timer = new AgentModel.Timer();
        timer.setName(NAME);
        timer.setActive(true);
        timer.setSchedule("0 0 * * * ?");
        beanManager.registerTimer(timer);

        AgentModel.Datasource datasource = new AgentModel.Datasource();
        datasource.setName(NAME);
        datasource.setActive(true);
        datasource.setType(DatasourceType.MYSQL);
        beanManager.registerDatasource(datasource);

        AgentModel.LocalDrive drive = new AgentModel.LocalDrive();
        drive.setName(NAME);
        drive.setActive(true);
        drive.setStorageRoot("/tmp/backup");
        beanManager.registerLocalDrive(drive);

        AgentModel.Storage storage = new AgentModel.Storage();
        storage.setName(NAME);
        storage.setActive(true);
        storage.setType(StorageType.LOCAL);
        storage.setLoc(NAME);
        beanManager.registerStroge(storage);

        assertThat(beanManager.findTimer(NAME).getName()).isEqualTo(NAME);
        assertThat(beanFactory.getBean(AgentBeanNames.datasource(NAME))).isInstanceOf(DataSourceFactoryMySql.class);
        assertThat(beanFactory.getBean(AgentBeanNames.localDrive(NAME), LocalDrive.class).getName()).isEqualTo(NAME);
        LStorage registered = (LStorage) beanManager.findStorage(NAME);
        assertThat(registered.getName()).isEqualTo(NAME);
        assertThat(registered.getLocalDrive().getName()).isEqualTo(NAME);

        storage.setActive(false);
        beanManager.registerStroge(storage);

        assertThat(beanFactory.containsBean(AgentBeanNames.storage(NAME))).isFalse();
        assertThat(beanFactory.getBean(AgentBeanNames.localDrive(NAME), LocalDrive.class).getName()).isEqualTo(NAME);
        assertThat(beanManager.findTimer(NAME).getName()).isEqualTo(NAME);
    }

    @Test
    void localAndGlobalDrivesCanShareLogicalName() {
        AgentModel.LocalDrive localDrive = new AgentModel.LocalDrive();
        localDrive.setName(NAME);
        localDrive.setActive(true);
        localDrive.setStorageRoot("/tmp/backup");
        beanManager.registerLocalDrive(localDrive);

        AgentModel.AWSS3Drive awsS3Drive = new AgentModel.AWSS3Drive();
        awsS3Drive.setName(NAME);
        awsS3Drive.setActive(true);
        awsS3Drive.setAccessKey("access");
        awsS3Drive.setSecretKey("secret");
        awsS3Drive.setRegion("us-east-1");
        awsS3Drive.setBucketName("bucket");
        awsS3Drive.setStorageRoot("/");
        beanManager.registerAWSS3Drive(awsS3Drive);

        AgentModel.Storage storage = new AgentModel.Storage();
        storage.setName(NAME);
        storage.setActive(true);
        storage.setType(StorageType.LOCAL);
        storage.setLoc(NAME);
        storage.setRootPath("root");
        beanManager.registerStroge(storage);

        assertThat(beanFactory.getBean(AgentBeanNames.localDrive(NAME), LocalDrive.class).getName()).isEqualTo(NAME);
        assertThat(beanFactory.getBean(AgentBeanNames.drive(NAME), AWSS3Drive.class).getName()).isEqualTo(NAME);
        LStorage registered = (LStorage) beanManager.findStorage(NAME);
        assertThat(registered.getLocalDrive().getName()).isEqualTo(NAME);
        assertThat(registered.getLocalDrive().getStorageRoot()).isEqualTo("/tmp/backup");
    }
}
